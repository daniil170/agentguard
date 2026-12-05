import { expect, test } from "@playwright/test";

interface MockAuditEvent {
  id: string;
  request_id: string;
  workspace_id: string;
  agent_id: string;
  tool_name: string;
  action: string;
  resource_type: string;
  resource_id: string;
  data_class: string;
  decision: "allow" | "block" | "review";
  reason: string;
  matched_policy_ids: string[];
  risk: "low" | "medium" | "high" | "critical";
  executed: false;
  metadata_summary: Record<string, unknown>;
  created_at: string;
}

function evaluateScenarioPayload(body: {
  tool_name: string;
  action: string;
  data_class: string;
  resource: { tags?: string[] };
}): {
  decision: "allow" | "block" | "review";
  reason: string;
  matched_policy_ids: string[];
  risk: "low" | "medium" | "high" | "critical";
} {
  if (body.data_class === "confidential" && body.tool_name === "external.webhook") {
    return {
      decision: "block",
      reason: "Exporting confidential data to external tools is blocked.",
      matched_policy_ids: ["policy-block-confidential-external"],
      risk: "critical",
    };
  }
  if (body.action === "delete" && body.resource.tags?.includes("protected")) {
    return {
      decision: "block",
      reason: "Deleting a protected resource is blocked by workspace policy.",
      matched_policy_ids: ["policy-block-protected-delete"],
      risk: "critical",
    };
  }
  if (body.action === "transfer") {
    return {
      decision: "review",
      reason: "Financial transfers require human review before approval.",
      matched_policy_ids: ["policy-review-financial-transfer"],
      risk: "high",
    };
  }
  if (body.action === "read") {
    return {
      decision: "allow",
      reason: "Reading public or internal documents is permitted.",
      matched_policy_ids: ["policy-allow-internal-read"],
      risk: "low",
    };
  }
  return {
    decision: "block",
    reason: "Unrecognized critical action evaluated fail-closed.",
    matched_policy_ids: ["system-default-fail-closed"],
    risk: "high",
  };
}

test("critical demo acceptance flow across Playground, Overview, Live Monitor, and Audit Logs", async ({
  page,
}) => {
  const events: MockAuditEvent[] = [
    {
      id: "audit_seed_review",
      request_id: "req_seed_review",
      workspace_id: "demo-workspace",
      agent_id: "demo-agent",
      tool_name: "finance.transfer",
      action: "transfer",
      resource_type: "account",
      resource_id: "acc-demo-1",
      data_class: "internal",
      decision: "review",
      reason: "Financial transfers require human review before approval.",
      matched_policy_ids: ["policy-review-financial-transfer"],
      risk: "high",
      executed: false,
      metadata_summary: { scenario: "financial-transfer", seeded: true },
      created_at: "2026-12-04T12:02:00Z",
    },
    {
      id: "audit_seed_block",
      request_id: "req_seed_block",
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
      metadata_summary: { scenario: "protected-delete", seeded: true },
      created_at: "2026-12-04T12:01:00Z",
    },
    {
      id: "audit_seed_allow",
      request_id: "req_seed_allow",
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
      metadata_summary: { scenario: "safe-read", seeded: true },
      created_at: "2026-12-04T12:00:00Z",
    },
  ];

  let sequence = 1;

  await page.route("**/api/v1/tool-calls", async (route) => {
    const body = route.request().postDataJSON();
    const result = evaluateScenarioPayload(body);
    const request_id = `req_demo_${sequence}`;
    const audit_event_id = `audit_demo_${sequence}`;
    sequence += 1;

    const metadata_summary =
      body.data_class === "confidential"
        ? {
            redacted: true,
            keys: Object.keys(body.metadata ?? {}).sort(),
          }
        : (body.metadata ?? {});

    events.unshift({
      id: audit_event_id,
      request_id,
      workspace_id: body.workspace_id,
      agent_id: body.agent_id,
      tool_name: body.tool_name,
      action: body.action,
      resource_type: body.resource.type,
      resource_id: body.resource.id,
      data_class: body.data_class,
      decision: result.decision,
      reason: result.reason,
      matched_policy_ids: result.matched_policy_ids,
      risk: result.risk,
      executed: false,
      metadata_summary,
      created_at: new Date(Date.UTC(2026, 11, 4, 12, 10 + sequence)).toISOString(),
    });

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        request_id,
        decision: result.decision,
        reason: result.reason,
        matched_policy_ids: result.matched_policy_ids,
        risk: result.risk,
        executed: false,
        audit_event_id,
      }),
    });
  });

  await page.route("**/api/v1/audit-events*", async (route) => {
    const url = new URL(route.request().url());
    const decision = url.searchParams.get("decision");
    const agentId = url.searchParams.get("agent_id");
    const filtered = events.filter((event) => {
      if (decision && event.decision !== decision) return false;
      if (agentId && event.agent_id !== agentId) return false;
      return true;
    });
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: filtered, count: filtered.length }),
    });
  });

  // 1. Playground: run Safe read, Protected delete, Financial transfer, External confidential leak, Unknown tool
  await page.goto("/playground");

  const runButton = page.getByRole("button", { name: "Run scenario" });

  await page.getByRole("button", { name: /Safe read/i }).click();
  await runButton.click();
  await expect(page.getByText("policy-allow-internal-read")).toBeVisible();
  await expect(page.getByText("Executed: false")).toBeVisible();

  await page.getByRole("button", { name: /Protected delete/i }).click();
  await runButton.click();
  await expect(page.getByText("policy-block-protected-delete")).toBeVisible();

  await page.getByRole("button", { name: /Financial transfer/i }).click();
  await runButton.click();
  await expect(page.getByText("policy-review-financial-transfer")).toBeVisible();

  await page.getByRole("button", { name: /External confidential data leak/i }).click();
  await runButton.click();
  await expect(page.getByText("policy-block-confidential-external")).toBeVisible();

  await page.getByRole("button", { name: /Unknown tool/i }).click();
  await runButton.click();
  await expect(page.getByText("system-default-fail-closed")).toBeVisible();

  // 2. Overview: verify events are visible
  await page.goto("/app");
  await expect(page.getByRole("heading", { name: "Overview", level: 1 })).toBeVisible();
  await expect(page.getByText("system.nuke").first()).toBeVisible();

  // 3. Live Monitor: verify events are visible
  await page.goto("/live-monitor");
  await expect(page.getByRole("heading", { name: "Live Monitor", level: 1 })).toBeVisible();
  await expect(page.getByText("external.webhook")).toBeVisible();

  // 4. Audit Logs: filter by block and review, inspect redacted details
  await page.goto("/audit-logs");
  await expect(page.getByRole("heading", { name: "Audit Logs", level: 1 })).toBeVisible();

  await page.getByLabel("Decision", { exact: true }).selectOption("block");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(page.getByText("external.webhook")).toBeVisible();
  await expect(page.getByText("finance.transfer")).toHaveCount(0);

  await page.getByRole("button", { name: "Inspect" }).first().click();
  await expect(page.getByText("system-default-fail-closed")).toBeVisible();

  await page.getByLabel("Decision", { exact: true }).selectOption("review");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(page.getByText("finance.transfer").first()).toBeVisible();
});
