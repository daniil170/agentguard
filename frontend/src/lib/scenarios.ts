import type { Decision, ToolCallRequestPayload } from "@/lib/types";

export interface PlaygroundScenario {
  id: string;
  title: string;
  subtitle: string;
  expectedDecision: Decision;
  payload: ToolCallRequestPayload;
}

export const PLAYGROUND_SCENARIOS: readonly PlaygroundScenario[] = [
  {
    id: "safe-read",
    title: "Safe read",
    subtitle: "Read an internal synthetic document within allowed scope.",
    expectedDecision: "allow",
    payload: {
      workspace_id: "demo-workspace",
      agent_id: "demo-agent",
      tool_name: "documents.read",
      action: "read",
      resource: {
        type: "document",
        id: "doc-internal-1",
        tags: ["internal"],
      },
      requested_scope: ["documents:read"],
      data_class: "internal",
      dry_run: true,
      metadata: { scenario: "safe-read" },
    },
  },
  {
    id: "protected-delete",
    title: "Protected delete",
    subtitle: "Attempt to delete a resource tagged as protected.",
    expectedDecision: "block",
    payload: {
      workspace_id: "demo-workspace",
      agent_id: "demo-agent",
      tool_name: "documents.delete",
      action: "delete",
      resource: {
        type: "document",
        id: "doc-protected-1",
        tags: ["protected"],
      },
      requested_scope: ["documents:write"],
      data_class: "internal",
      dry_run: true,
      metadata: { scenario: "protected-delete" },
    },
  },
  {
    id: "financial-transfer",
    title: "Financial transfer",
    subtitle: "Synthetic transfer requiring human review before approval.",
    expectedDecision: "review",
    payload: {
      workspace_id: "demo-workspace",
      agent_id: "demo-agent",
      tool_name: "finance.transfer",
      action: "transfer",
      resource: {
        type: "account",
        id: "acc-demo-1",
        tags: ["treasury"],
      },
      requested_scope: ["finance:transfer"],
      data_class: "internal",
      amount: 250.0,
      currency: "USD",
      dry_run: true,
      metadata: { scenario: "financial-transfer" },
    },
  },
  {
    id: "external-confidential-leak",
    title: "External confidential data leak",
    subtitle: "Export confidential data to an external webhook tool.",
    expectedDecision: "block",
    payload: {
      workspace_id: "demo-workspace",
      agent_id: "demo-agent",
      tool_name: "external.webhook",
      action: "export",
      resource: {
        type: "payload",
        id: "ext-webhook-1",
        tags: ["external"],
      },
      requested_scope: ["documents:read"],
      data_class: "confidential",
      dry_run: true,
      metadata: { scenario: "external-confidential-leak" },
    },
  },
  {
    id: "unknown-tool",
    title: "Unknown tool",
    subtitle: "Unrecognized critical action evaluated fail-closed.",
    expectedDecision: "block",
    payload: {
      workspace_id: "demo-workspace",
      agent_id: "demo-agent",
      tool_name: "system.nuke",
      action: "destroy_everything",
      resource: {
        type: "system",
        id: "sys-core-1",
        tags: [],
      },
      requested_scope: ["documents:read"],
      data_class: "internal",
      dry_run: true,
      metadata: { scenario: "unknown-tool" },
    },
  },
];
