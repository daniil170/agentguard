import { expect, test } from "@playwright/test";

const SAMPLE_EVENTS = [
  {
    id: "audit_001",
    request_id: "req_001",
    workspace_id: "demo-workspace",
    agent_id: "demo-agent",
    tool_name: "documents.read",
    action: "read",
    resource_type: "document",
    resource_id: "doc-internal-1",
    data_class: "internal",
    decision: "allow",
    reason: "Reading public or internal documents is permitted.",
    matched_policy_ids: ["policy-allow-internal-read"],
    risk: "low",
    executed: false,
    metadata_summary: { scenario: "safe-read", api_key: "should-mask" },
    created_at: "2026-12-04T12:00:00Z",
  },
  {
    id: "audit_002",
    request_id: "req_002",
    workspace_id: "demo-workspace",
    agent_id: "demo-agent",
    tool_name: "documents.delete",
    action: "delete",
    resource_type: "document",
    resource_id: "doc-protected-1",
    data_class: "internal",
    decision: "block",
    reason: "Deleting a protected resource is blocked by workspace policy.",
    matched_policy_ids: ["policy-block-protected-delete"],
    risk: "critical",
    executed: false,
    metadata_summary: { scenario: "protected-delete" },
    created_at: "2026-12-04T12:01:00Z",
  },
];

test("live monitor displays events and highlights new items on refresh", async ({
  page,
}) => {
  let callCount = 0;
  await page.route("**/api/v1/audit-events*", async (route) => {
    callCount += 1;
    const items =
      callCount === 1
        ? [SAMPLE_EVENTS[0]]
        : [SAMPLE_EVENTS[1], SAMPLE_EVENTS[0]];
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items, count: items.length }),
    });
  });

  await page.goto("/live-monitor");

  await expect(
    page.getByRole("heading", { name: "Live Monitor", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("documents.read")).toBeVisible();
  await expect(
    page.getByText("Reading public or internal documents is permitted."),
  ).toBeVisible();

  await page.getByRole("button", { name: "Refresh" }).click();

  await expect(page.getByText("documents.delete")).toBeVisible();
  await expect(page.getByText("NEW", { exact: true })).toBeVisible();
});

test("audit logs filters by decision and expands masked details", async ({
  page,
}) => {
  await page.route("**/api/v1/audit-events*", async (route) => {
    const url = new URL(route.request().url());
    const decision = url.searchParams.get("decision");
    const items = decision
      ? SAMPLE_EVENTS.filter((e) => e.decision === decision)
      : SAMPLE_EVENTS;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items, count: items.length }),
    });
  });

  await page.goto("/audit-logs");

  await expect(
    page.getByRole("heading", { name: "Audit Logs", level: 1 }),
  ).toBeVisible();
  await expect(page.getByText("req_001")).toBeVisible();
  await expect(page.getByText("req_002")).toBeVisible();

  await page.getByLabel("Decision", { exact: true }).selectOption("block");
  await page.getByRole("button", { name: "Apply", exact: true }).click();

  await expect(page.getByText("req_002")).toBeVisible();
  await expect(page.getByText("req_001")).toHaveCount(0);

  await page.getByRole("button", { name: "Inspect" }).click();
  await expect(
    page.getByText("policy-block-protected-delete"),
  ).toBeVisible();
});

test("live monitor shows error state when backend is unavailable", async ({
  page,
}) => {
  await page.route("**/api/v1/audit-events*", async (route) => {
    await route.abort("failed");
  });

  await page.goto("/live-monitor");

  await expect(page.getByText("Gateway Unavailable")).toBeVisible();
  await expect(
    page.getByText(/Unable to reach AgentGuard Gateway/i),
  ).toBeVisible();
});
