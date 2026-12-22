import { test, expect, type Page } from "@playwright/test";
import { exampleText } from "../src/lib/intake";

const chat = {
  provider: null,
  model: null,
  task: "Chat",
  requests: 40000,
  period: "monthly",
  input: null,
  output: null,
  prefix: null,
  batch: null,
  quality: null,
  inferred: ["task"],
};
const tagging = {
  ...chat,
  task: "Classification / extraction",
  period: null,
  requests: 200000,
};

async function open(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Describe with AI" }).click();
  await page.getByRole("button", { name: "Use example description" }).click();
  await expect(page.getByRole("textbox")).toHaveValue(exampleText);
  await page.getByRole("button", { name: "Review my workload" }).click();
}

test("corrects two extracted lines before pricing", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await page.route("**/api/intake", (route) =>
    route.fulfill({ json: { lines: [chat, tagging] } }),
  );
  await open(page);
  const groups = page.getByRole("group", { name: /Workload/ });
  await expect(groups).toHaveCount(2);
  await expect(page.getByRole("complementary")).toHaveCount(0);
  await expect(page.getByText("Inferred", { exact: true })).toHaveCount(2);
  for (const [i, group] of (await groups.all()).entries()) {
    await expect(
      group.getByRole("spinbutton", { name: /Requests/ }),
    ).toHaveValue(i ? "200000" : "40000");
    await group
      .getByRole("combobox", { name: /Exact model/ })
      .selectOption("gpt-6.1-terra");
    await group
      .getByRole("spinbutton", { name: /Input tokens/ })
      .fill(i ? "600" : "2400");
    await group
      .getByRole("spinbutton", { name: /Output tokens/ })
      .fill(i ? "40" : "300");
  }
  await groups
    .first()
    .getByRole("combobox", { name: /Task/ })
    .selectOption("RAG / Q&A");
  await expect(
    groups.first().getByRole("combobox", { name: /Task Edited/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Calculate receipt" }).click();
  await expect(page.getByRole("complementary")).toHaveCount(0);
  await page.getByRole("checkbox", { name: /checked the period/ }).check();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.getByRole("button", { name: "Calculate receipt" }).click();
  await expect(page.getByRole("complementary")).toContainText("$316.00");
  await expect(page.getByRole("complementary")).toContainText("RAG / Q&A");
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    exampleText,
  );
});

for (const [error, status] of [
  ["disabled", 503],
  ["limit", 429],
  ["timeout", 504],
  ["provider", 502],
  ["invalid-json", 200],
  ["schema", 200],
] as const) {
  test("recovers manual edits after " + error, async ({ page }) => {
    await page.route("**/api/intake", (route) =>
      route.fulfill({
        status,
        body: error === "invalid-json" ? "broken" : JSON.stringify({ error }),
      }),
    );
    await page.goto("/");
    await page.getByRole("spinbutton", { name: /Requests/ }).fill("12345");
    await open(page);
    await expect(
      page
        .getByRole("region", { name: "Describe workload" })
        .getByRole("alert"),
    ).toContainText("edits are safe");
    await expect(page.getByRole("textbox")).toHaveValue(exampleText);
    await page.getByRole("button", { name: "Continue manually" }).click();
    await expect(
      page.getByRole("spinbutton", { name: /Requests/ }),
    ).toHaveValue("12345");
    await expect(page.getByRole("complementary")).toBeVisible();
  });
}
test("separates intake field names from status when styles are unavailable", async ({
  page,
}) => {
  await page.route("**/*.css", (route) => route.abort());
  await page.route("**/api/intake", (route) =>
    route.fulfill({ json: { lines: [chat] } }),
  );
  await open(page);
  const task = page.getByRole("combobox", { name: /^Task/ });
  await expect(task).toHaveAccessibleName("Task Inferred");
  await task.selectOption("RAG / Q&A");
  await expect(task).toHaveAccessibleName("Task Edited");
  await expect(task).toHaveValue("RAG / Q&A");
});
