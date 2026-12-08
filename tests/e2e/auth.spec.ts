import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { E2E_DEMO_PASSWORD } from "../../playwright.config";

const seriousViolations = async (page: Page) =>
  (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === "serious" || v.impact === "critical");

// Alerts are looked up inside <main>: Next's route announcer is also role="alert".
const formAlert = (page: Page) => page.getByRole("main").getByRole("alert");

const uniqueEmail = () => `e2e-${String(Date.now())}-${String(Math.floor(Math.random() * 1e6))}@example.com`;

test("a visitor signs up, signs out and signs back in", async ({ page }) => {
  const email = uniqueEmail();
  const password = "e2e-correct-horse-1";

  await page.goto("/sign-up");
  await expect(page.getByRole("heading", { level: 1, name: "Create your account" })).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);

  await page.getByLabel("Full name").fill("Aisyah Rahman");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("button", { name: /Signed in as Aisyah Rahman/ })).toBeVisible();
  // Customers never see the staff portal.
  await expect(page.getByRole("button", { name: "Staff Portal" })).toHaveCount(0);

  await page.getByRole("button", { name: /Signed in as Aisyah Rahman/ }).click();
  await page.getByRole("button", { name: "Sign Out" }).click();
  await expect(page.getByRole("button", { name: "Register / Login" })).toBeVisible();

  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("button", { name: /Signed in as Aisyah Rahman/ })).toBeVisible();
});

test("a wrong password gets the same generic error as an unknown email", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(`accounts@demo.orbix.test`);
  await page.getByLabel("Password").fill("not-the-password-1");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(formAlert(page)).toHaveText("Email or password is incorrect.");

  await page.getByLabel("Email").fill(uniqueEmail());
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(formAlert(page)).toHaveText("Email or password is incorrect.");
});

test("staff see only the portal views their roles allow", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("prepress@demo.orbix.test");
  await page.getByLabel("Password").fill(E2E_DEMO_PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("button", { name: /Signed in as Jason Tan/ })).toBeVisible();

  await page.getByRole("button", { name: "Staff Portal" }).first().click();
  const tabs = page.getByRole("tablist", { name: "Staff role" }).getByRole("tab");
  await expect(tabs).toHaveText(["Pre-Press"]);
});

test("the sign-in dialog opens from the navbar and closes with Escape", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Register / Login" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Sign in" });
  await expect(dialog).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("a reset link without a valid token explains what happened", async ({ page }) => {
  await page.goto("/reset-password?error=INVALID_TOKEN");
  await expect(formAlert(page)).toContainText("invalid or has expired");
});
