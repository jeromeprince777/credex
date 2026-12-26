import { test, expect } from "@playwright/test";

for (const width of [375, 1440]) {
  test("reviews the sample at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const receipt = page.getByRole("complementary");
    await expect(receipt).toContainText("$286.40");
    await expect(receipt).toContainText("$3,436.80");
    await expect(receipt).toContainText(
      "Lower token rates save $144.00 and batching delayed work saves $8.00.",
    );
    await page.locator("summary").press("Enter");
    await page.getByRole("checkbox", { name: "switching" }).uncheck();
    await expect(receipt).toContainText("Route 10,000");
    await expect(receipt).toContainText("Routing routine requests saves");
    await page.getByRole("checkbox", { name: "routing" }).uncheck();
    await expect(receipt).toContainText("20000 cold");
    await expect(receipt).toContainText("$96.80");
    await page.getByRole("checkbox", { name: "cache" }).uncheck();
    await expect(receipt).toContainText("$80.00");
    await page.getByRole("checkbox", { name: "batch" }).uncheck();
    await expect(receipt).toContainText("No cheaper plan");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
}

test("corrects invalid volume and restores the example", async ({ page }) => {
  await page.goto("/");
  const requests = page.getByRole("spinbutton", { name: /Requests/ });
  await requests.fill("-1");
  await expect(
    page.getByRole("complementary").getByRole("alert"),
  ).toContainText("Check workload 1");
  await requests.fill("0");
  await expect(page.getByRole("complementary")).toContainText("$152.00");
  await page.getByRole("button", { name: "Try a support bot example" }).click();
  await expect(requests).toHaveValue("40000");
  await page.getByRole("button", { name: "Duplicate Support chat" }).click();
  await expect(page.getByRole("complementary")).toContainText("$472.00");
  await page.getByRole("button", { name: "Remove Chat", exact: true }).click();
  await expect(page.getByRole("complementary")).toContainText("$316.00");
});

test("persists valid structured edits and clears them", async ({ page }) => {
  await page.goto("/");
  const provider = page.getByRole("combobox", { name: "Provider" });
  const model = page.getByRole("combobox", { name: "Model" });
  await provider.selectOption("DeepSeek");
  await expect(page.getByText(/DeepSeek offers Pro/)).toBeVisible();
  await provider.selectOption("Together");
  await model.selectOption("deepseek-ai/DeepSeek-V4.1-Flash-1017");
  await expect(page.getByText(/Together bills this checkpoint/)).toBeVisible();
  await provider.selectOption("DeepSeek");
  await model.selectOption("deepseek-flash");
  await page.getByRole("slider", { name: /Easy requests/ }).press("ArrowRight");
  await page.getByRole("button", { name: "Add workload" }).click();
  await page.locator("summary").click();
  await page.getByRole("checkbox", { name: "switching" }).uncheck();
  await page.reload();
  await expect(provider).toHaveValue("DeepSeek");
  await expect(model).toHaveValue("deepseek-flash");
  await expect(page.getByRole("slider", { name: /Easy requests/ })).toHaveValue(
    "26",
  );
  await expect(page.getByRole("button", { name: /^Chat / })).toBeVisible();
  await page.locator("summary").click();
  await expect(
    page.getByRole("checkbox", { name: "switching" }),
  ).not.toBeChecked();
  await page.getByRole("button", { name: "Clear saved data" }).click();
  await page.reload();
  await expect(model).toHaveValue("gpt-6.1-terra");
  expect(
    await page.evaluate(() => localStorage.getItem("token-receipt.workload")),
  ).toBeNull();
});
test("drops unknown versions and stays usable without storage", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("token-receipt.workload", '{"version":99}'),
  );
  await page.goto("/");
  await expect(page.getByText("Saved version unavailable")).toBeVisible();
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw Error("denied");
    };
  });
  await page.getByRole("spinbutton", { name: /Requests/ }).fill("0");
  await expect(page.getByText("Storage unavailable")).toBeVisible();
  await expect(page.getByRole("complementary")).toContainText("$152.00");
});
test("flags context overflow and preserves the last valid edit", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("combobox", { name: "Provider" })
    .selectOption("Together");
  await page
    .getByRole("combobox", { name: "Model" })
    .selectOption("meta-models/Muse-Glimmer-30B");
  const input = page.getByRole("spinbutton", { name: /Input tokens/ });
  await input.fill("131072");
  await expect(page.getByText(/Use at most 131,072/)).toBeVisible();
  await page.reload();
  await expect(input).toHaveValue("2400");
  await expect(page.getByRole("combobox", { name: "Model" })).toHaveValue(
    "meta-models/Muse-Glimmer-30B",
  );
});

test("protects the initial sample until the draft is ready", async ({
  page,
}) => {
  let resume!: () => void;
  const gate = new Promise<void>((resolve) => {
    resume = resolve;
  });
  await page.route("**/_next/static/**/*.js", async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  const requests = page.locator('input[type="number"]').first();
  try {
    await expect(requests).toBeDisabled({ timeout: 3000 });
    await expect(page.locator("#describe")).toBeDisabled();
  } finally {
    resume();
  }
  await expect(requests).toBeEnabled();
  await requests.fill("12345");
  await page.reload();
  await expect(requests).toHaveValue("12345");
});

test("can recover a blocked editor without losing the saved workload", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const input = page.locator('input[type="number"]').first();
  await input.fill("54321");
  const scripts = "**/_next/static/**/*.js";
  await page.route(scripts, (route) => route.abort());
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(input).toBeDisabled();
  const reload = page.getByRole("link", { name: "reload the editor" });
  await expect(reload).toBeVisible({ timeout: 11000 });
  await expect(reload).toBeInViewport();
  await page.unroute(scripts);
  await reload.click();
  await expect(input).toBeEnabled();
  await expect(input).toHaveValue("54321");
  await expect(reload).toHaveCount(0);
});

test("navigates a live mobile estimate with the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const requests = page.getByRole("spinbutton", { name: /Requests/ });
  await expect(requests).toBeEnabled();
  const jump = page.getByRole("link", { name: /View receipt/ });
  await expect(jump).toContainText("$286.40");
  await expect(jump).toBeInViewport();
  await requests.fill("0");
  await expect(jump).toContainText("$152.00");
  await jump.press("Enter");
  await expect(page.getByRole("complementary")).toBeFocused();
  await page.getByRole("link", { name: /Edit workload/ }).press("Enter");
  await expect(
    page.getByRole("region", { name: "Workload editor" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Add workload" }).press("Enter");
  await expect(
    page.getByRole("button", { name: "Chat", exact: true }),
  ).toBeFocused();
  await page
    .getByRole("button", { name: "Remove Chat", exact: true })
    .press("Enter");
  await expect(
    page.getByRole("button", { name: "Ticket tagging", exact: true }),
  ).toBeFocused();
  await expect(page.getByText("Sample workload")).toHaveCount(0);
});

test("keeps the manual editor usable if the AI script cannot load", async ({
  page,
}) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Describe with AI" });
  await expect(button).toBeEnabled();
  await page.route("**/_next/static/**/*.js", (route) => route.abort());
  await button.click();
  await expect(page.getByText(/AI review couldn’t load/)).toBeVisible();
  await page.getByRole("spinbutton", { name: /Requests/ }).fill("0");
  await expect(page.getByRole("complementary")).toContainText("$152.00");
});

test("converts estimates at a private INR rate without changing the public workload", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await page.getByRole("button", { name: "View in INR" }).click();
  const rate = page.getByLabel("Rupees per US dollar");
  for (const invalid of ["0", "-10", "12e2", "1.0000001"]) {
    await rate.fill(invalid);
    await expect(rate).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator(".converted")).toHaveCount(0);
  }
  await rate.fill("83.25");
  const result = page.locator(".converted");
  await expect(result).toContainText("₹26,307.00");
  await expect(result).toContainText("₹2,464.20");
  await expect(result).toContainText("₹23,842.80");
  await expect(result).toContainText("₹2,86,113.60");
  await page.getByRole("spinbutton", { name: /Requests/ }).fill("0");
  await expect(result).toContainText("₹12,654.00");
  await expect(page.locator(".saving")).toContainText("$152.00");
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(375);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    "83.25",
  );
  await page.route("**/api/reports", (route) => route.fulfill({ status: 429 }));
  const publish = page.waitForRequest("**/api/reports");
  await page.getByRole("button", { name: "Create share link" }).click();
  expect((await publish).postData()).not.toContain("83.25");
  await page.getByRole("button", { name: "Hide INR" }).click();
  await expect(result).toBeHidden();
});

test("gives task-specific checks before a model change", async ({ page }) => {
  await page.goto("/");
  await page.locator("summary").click();
  await expect(page.locator(".qualityCheck")).toHaveCount(2);
  await expect(page.locator(".qualityCheck").first()).toContainText(
    "invented facts",
  );
  await expect(page.locator(".qualityCheck").last()).toContainText(
    "Validate JSON",
  );
  await page
    .getByRole("combobox", { name: "Task type" })
    .selectOption("Code generation");
  await expect(page.locator(".qualityCheck").first()).toContainText(
    "unit tests",
  );
});
