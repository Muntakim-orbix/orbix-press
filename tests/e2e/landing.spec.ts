import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("landing page loads without serious accessibility violations", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/ORBIX PRESS/i);

  const results = await new AxeBuilder({ page }).analyze();
  expect(
    results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    ),
  ).toEqual([]);
});
