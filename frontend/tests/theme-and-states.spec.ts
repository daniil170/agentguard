import { expect, test } from "@playwright/test";

test("theme switcher supports Light, Dark, and System themes", async ({
  page,
}) => {
  await page.goto("/policies");

  await page.getByRole("button", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);

  await page.getByRole("button", { name: "Light" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);

  await page.getByRole("button", { name: "System" }).click();
});

test("policies page shows built-in read-only rules", async ({ page }) => {
  await page.goto("/policies");

  await expect(
    page.getByRole("heading", { name: "Policies", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("Built-in · Read-only in MVP")).toBeVisible();
  await expect(page.getByText(/documents\.read/)).toBeVisible();
  await expect(page.getByText(/documents\.delete/)).toBeVisible();
  await expect(page.getByText(/finance\.transfer/)).toBeVisible();
  await expect(page.getByText(/external\.webhook/)).toBeVisible();
  await expect(page.getByText(/unknown\.\* fail-closed/)).toBeVisible();
});

test("401 state offers Configure Bearer Token opening auth popover", async ({
  page,
}) => {
  await page.route("**/api/v1/audit-events*", async (route) => {
    await route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ detail: "Missing or invalid Authorization header." }),
    });
  });

  await page.goto("/audit-logs");
  await expect(page.getByText("Authentication required")).toBeVisible();
  await page.getByRole("button", { name: "Configure Bearer Token" }).click();
  await expect(page.getByText("Authentication Boundary")).toBeVisible();
});

test("overview empty state runs 3 sample scenarios and mobile has no overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });

  await page.route("**/api/v1/audit-events*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [], count: 0 }),
    });
  });

  await page.goto("/app");
  await expect(
    page.getByText("Workspace has no audit events yet"),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Run 3 sample scenarios" }),
  ).toBeVisible();

  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasOverflow).toBe(false);
});

test("collapsible sidebar persists across reload and supports navigation in both states", async ({
  page,
}) => {
  await page.goto("/policies");

  const sidebar = page.locator("aside[data-collapsed]");
  await expect(sidebar).toHaveAttribute("data-collapsed", "false");

  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(sidebar).toHaveAttribute("data-collapsed", "true");

  // Navigation works when collapsed
  await page.getByRole("link", { name: "Playground" }).click();
  await expect(
    page.getByRole("heading", { name: "Playground", level: 1 }),
  ).toBeVisible();

  // State persists across reload
  await page.reload();
  await expect(page.locator("aside[data-collapsed]")).toHaveAttribute(
    "data-collapsed",
    "true",
  );

  // Expand back and navigate
  await page.getByRole("button", { name: "Expand sidebar" }).click();
  await expect(page.locator("aside[data-collapsed]")).toHaveAttribute(
    "data-collapsed",
    "false",
  );
  await page.getByRole("link", { name: "Policies" }).click();
  await expect(
    page.getByRole("heading", { name: "Policies", level: 1 }),
  ).toBeVisible();
});

test("playground input payload is collapsible via Show payload / Hide payload", async ({
  page,
}) => {
  await page.goto("/playground");

  const showBtn = page.getByRole("button", { name: "Show payload" });
  await expect(showBtn).toBeVisible();
  await expect(page.getByText('"workspace_id": "demo-workspace"')).toHaveCount(
    0,
  );

  await showBtn.click();
  await expect(page.getByText('"workspace_id": "demo-workspace"')).toBeVisible();

  await page.getByRole("button", { name: "Hide payload" }).click();
  await expect(page.getByText('"workspace_id": "demo-workspace"')).toHaveCount(
    0,
  );
});
