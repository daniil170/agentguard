import { expect, test } from "@playwright/test";

test("public landing page renders product overview and auth CTAs", async ({
  page,
}) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", {
      name: /Stop unsafe AI agent actions before they execute/i,
    }),
  ).toBeVisible();

  await expect(page.getByText("Deterministic Policy Gateway", { exact: true })).toBeVisible();
  await expect(page.getByText("ALLOW", { exact: true })).toBeVisible();
  await expect(page.getByText("BLOCK", { exact: true })).toBeVisible();
  await expect(page.getByText("REVIEW", { exact: true })).toBeVisible();

  // Landing page must be independent of AppShell (no sidebar, demo banner, or auth status pill)
  await expect(page.locator("aside")).toHaveCount(0);
  await expect(page.getByText("Demo uses synthetic data")).toHaveCount(0);
  await expect(page.getByText(/Auth: Missing/)).toHaveCount(0);

  await page.getByRole("link", { name: "Sign in" }).first().click();
  await expect(page).toHaveURL(/\/auth\/?\?mode=signin/);
  await expect(
    page.getByRole("heading", { name: "Sign in to AgentGuard" }),
  ).toBeVisible();
});

test("landing Create account CTA navigates to signup mode and toggles", async ({
  page,
}) => {
  await page.goto("/");

  await page.getByRole("link", { name: "Create account" }).first().click();
  await expect(page).toHaveURL(/\/auth\/?\?mode=signup/);
  await expect(
    page.getByRole("heading", { name: "Create an AgentGuard account" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "Sign in" }).first().click();
  await expect(
    page.getByRole("heading", { name: "Sign in to AgentGuard" }),
  ).toBeVisible();
});

test("dashboard /app renders AppShell sidebar", async ({ page }) => {
  await page.goto("/app");
  await expect(page.locator("aside")).toBeVisible();
  await expect(page.getByText("Demo uses synthetic data").first()).toBeVisible();
});
