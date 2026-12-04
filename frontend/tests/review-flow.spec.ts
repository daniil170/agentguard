import { expect, test } from "@playwright/test";

test("audit logs allows safe dry-run approve on review event", async ({
  page,
}) => {
  await page.route("**/api/v1/audit-events*", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        items: [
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
            metadata_summary: { scenario: "financial-transfer" },
            created_at: "2026-12-04T12:02:00Z",
          },
        ],
        count: 1,
      }),
    });
  });

  await page.route("**/api/v1/reviews/audit_seed_review/decision", async (route) => {
    const body = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        review_id: "rev_demo_1",
        audit_event_id: "audit_seed_review",
        workspace_id: "demo-workspace",
        decision: body.decision,
        comment: body.comment ?? "",
        reviewer_user_id: "demo-user",
        executed: false,
        created_at: "2026-12-04T12:05:00Z",
      }),
    });
  });

  await page.goto("/audit-logs");
  await page.getByRole("button", { name: "Inspect" }).click();

  await expect(page.getByText("Human Review Decision (dry-run)")).toBeVisible();
  await page
    .getByLabel("Review comment for req_seed_review")
    .fill("Approved synthetic transfer");
  await page.getByRole("button", { name: "Approve (dry-run)" }).click();

  await expect(page.getByText(/Recorded:.*APPROVED.*executed: false/i)).toBeVisible();
});
