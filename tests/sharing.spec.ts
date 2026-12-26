import { test, expect } from "@playwright/test";

test("reopens a frozen receipt without JavaScript and fetches its social card", async ({
  page,
  browser,
  request,
  baseURL,
}) => {
  await page.goto("/");
  await expect(page.getByLabel("Email", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Create share link" }).click();
  const link = page.getByLabel("Public receipt URL");
  await expect(link).toBeVisible();
  const url = await link.inputValue();
  expect(url).toMatch(new RegExp("^" + baseURL + "/r/[a-f0-9-]{36}$"));
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByText("Link copied")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);
  await page.getByRole("spinbutton", { name: /Requests/ }).fill("0");
  await expect(link).toHaveCount(0);
  const clean = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 375, height: 810 },
  });
  try {
    const view = await clean.newPage();
    await view.goto(url);
    await view.reload();
    await expect(view.locator(".amount")).toContainText("$286.40");
    await expect(view.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      url,
    );
    await expect(view.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      url + "/card.png",
    );
    await expect(view.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
    await view.locator("summary").first().click();
    await expect(view.getByText(/40,000 ×/).first()).toBeVisible();
    expect(
      await view.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(375);
    const card = await request.get(url + "/card.png");
    expect(card.headers()["content-type"]).toBe("image/png");
    const bytes = await card.body();
    expect(bytes.toString("ascii", 1, 4)).toBe("PNG");
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([
      1200, 630,
    ]);
    const invalid = await view.goto(baseURL + "/r/missing");
    expect(invalid?.status()).toBe(404);
    await view.getByRole("link", { name: "create a new receipt" }).click();
    await expect(view).toHaveURL(baseURL + "/");
  } finally {
    await clean.close();
  }
});

test("saves a private request locally and keeps contact fields off the report", async ({
  page,
  request,
}) => {
  test.skip(
    !!process.env.TEST_URL,
    "Only use the local emulator for synthetic contacts",
  );
  await page.setViewportSize({ width: 375, height: 840 });
  await page.goto("/");
  await page.getByRole("spinbutton", { name: /Requests/ }).fill("1000000");
  await expect(page.getByText("Request a Meterline call")).toBeVisible();
  await page.getByRole("button", { name: "Create share link" }).click();
  const url = await page.getByLabel("Public receipt URL").inputValue();
  await expect(page.getByText(/Email delivery is unavailable/)).toBeVisible();
  await page
    .getByLabel("Email", { exact: true })
    .fill("sample@example.invalid");
  await page.getByText(/Add optional company/).click();
  await page.getByLabel("Company (optional)").fill("PrivateSample");
  await page.getByLabel("Role (optional)").fill("PrivateRole");
  await page.getByLabel(/Monthly LLM spend/).selectOption("$10,000+");
  await page.getByLabel(/I agree/).check();
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.getByRole("button", { name: "Request a Meterline call" }).click();
  await expect(page.getByText(/Request saved privately/)).toBeVisible();
  expect(await (await request.get(url)).text()).not.toMatch(
    /sample@example|PrivateSample|PrivateRole|10,000\+/,
  );
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    "sample@example",
  );
});
test("keeps the public receipt through a mail retry and confirms acceptance once", async ({
  page,
}) => {
  const id = "27b8ad29-2b03-4728-8d2f-79037b23e5bc";
  const attempts: unknown[] = [];
  await page.route("**/api/reports", (route) =>
    route.fulfill({
      status: 201,
      json: {
        id,
        url: "https://example.invalid/r/" + id,
        offer: "save",
        mailReady: true,
      },
    }),
  );
  await page.route("**/api/leads", (route) => {
    attempts.push(route.request().postDataJSON());
    return route.fulfill({
      json: { status: attempts.length === 1 ? "retry" : "accepted" },
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Create share link" }).click();
  const email = page.getByLabel("Email", { exact: true });
  await email.fill("receipt@example.invalid");
  const submit = page.getByRole("button", { name: "Email my receipt" });
  await submit.click();
  await expect(page.getByRole("checkbox", { name: /I agree/ })).toBeFocused();
  expect(attempts).toHaveLength(0);
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  await submit.click();
  await expect(page.getByText(/Email is unconfirmed/)).toBeVisible();
  await expect(email).toHaveValue("receipt@example.invalid");
  await expect(page.getByLabel("Public receipt URL")).toHaveValue(
    "https://example.invalid/r/" + id,
  );
  await submit.click();
  await expect(page.getByText(/email provider accepted/)).toBeVisible();
  await expect(submit).toHaveCount(0);
  const expected = {
    reportId: id,
    email: "receipt@example.invalid",
    consent: true,
    intent: "save",
  };
  expect(attempts).toEqual([expected, expected]);
  await expect(
    page.getByRole("link", { name: "Open receipt" }),
  ).toHaveAttribute("href", "https://example.invalid/r/" + id);
});
test("keeps estimates readable when sharing fails", async ({ page }) => {
  await page.route("**/api/reports", (route) => route.fulfill({ status: 429 }));
  await page.goto("/");
  await page.locator("summary").click();
  const toggles = page.locator(".toggles input");
  await expect(toggles).toHaveCount(4);
  for (const box of await toggles.all()) await box.uncheck();
  await expect(
    page.getByText("Tell me when prices drop for my stack"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Create share link" }).click();
  await expect(page.getByText(/Too many attempts/)).toBeVisible();
  await expect(page.locator(".saving")).toContainText("$0.00");
});

test("prints a receipt locally without publishing or exposing the private form", async ({
  page,
}) => {
  let reports = 0;
  await page.route("**/api/reports", (route) => {
    reports++;
    return route.fulfill({
      status: 201,
      json: {
        id: "123",
        url: "https://example.invalid/r/123",
        offer: "save",
        mailReady: false,
      },
    });
  });
  await page.addInitScript(() => {
    window.print = () => {
      document.body.dataset.printed = "yes";
    };
  });
  await page.goto("/");
  const print = page.getByRole("button", { name: "Print / Save PDF" });
  await print.click();
  await expect(page.locator("body")).toHaveAttribute("data-printed", "yes");
  expect(reports).toBe(0);
  await page.getByRole("button", { name: "Create share link" }).click();
  const input = page.getByLabel("Email", { exact: true });
  await input.fill("private@example.invalid");
  await page.emulateMedia({ media: "print" });
  await expect(input).toBeHidden();
  await expect(page.locator(".sharing")).toBeHidden();
  await expect(page.locator(".editor")).toBeHidden();
  await expect(page.locator(".printNote")).toBeVisible();
  await expect(page.locator(".saving")).toContainText("$286.40");
  await expect(page.locator(".saving")).toBeVisible();
  await page.emulateMedia({ media: "screen" });
  await expect(input).toHaveValue("private@example.invalid");
});
