import { expect, test } from "@playwright/test";

test("playground smoke test renders scenarios and safety notice", async ({
  page,
}) => {
  await page.goto("/playground");

  await expect(
    page.getByRole("heading", { name: "Playground", level: 1 }),
  ).toBeVisible();

  await expect(
    page.getByText("Demo uses synthetic data. Do not enter secrets."),
  ).toBeVisible();

  await expect(
    page.getByRole("heading", { name: "Safe read", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Protected delete", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Financial transfer", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "External confidential data leak",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Unknown tool", exact: true }),
  ).toBeVisible();

  await expect(page.getByText("Authentication Boundary")).toBeVisible();
});
