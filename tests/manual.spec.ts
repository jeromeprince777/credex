import { test, expect } from "@playwright/test";

for (const width of [375, 1440]) {
  test("reviews the sample at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const receipt = page.getByRole("complementary");
    await expect(receipt).toContainText("$168.80");
    await expect(receipt).toContainText("$2,025.60");
    await page.locator("summary").press("Enter");
    await expect(receipt).toContainText("20000 writes");
    await page.getByRole("checkbox", { name: "cache" }).uncheck();
    await expect(receipt).toContainText("$152.00");
    await page.getByRole("checkbox", { name: "batch" }).uncheck();
    await expect(receipt).toContainText("$144.00");
    await page.getByRole("checkbox", { name: "switching" }).uncheck();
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
