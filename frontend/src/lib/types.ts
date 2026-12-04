export type Decision = "allow" | "block" | "review";
export type RiskLevel = "low" | "medium" | "high" | "critical";

export interface ResourceRef {
  type: string;
  id: string;
  tags: string[];
}

export interface ToolCallRequestPayload {
  workspace_id: string;
  agent_id: string;
  tool_name: string;
  action: string;
  resource: ResourceRef;
  requested_scope: string[];
  data_class: string;
  amount?: number | null;
  currency?: string | null;
  dry_run: boolean;
  metadata: Record<string, unknown>;
}

export interface ToolCallResponse {
  request_id: string;
  decision: Decision;
  reason: string;
  matched_policy_ids: string[];
  risk: RiskLevel;
  executed: boolean;
  audit_event_id: string;
}

export interface AuditEventItem {
  id: string;
  request_id: string;
  workspace_id: string;
  agent_id: string;
  tool_name: string;
  action: string;
  resource_type: string;
  resource_id: string;
  data_class: string;
  decision: Decision;
  reason: string;
  matched_policy_ids: string[];
  risk: RiskLevel;
  executed: boolean;
  metadata_summary: Record<string, unknown>;
  created_at: string;
}

export interface AuditEventListResponse {
  items: AuditEventItem[];
  count: number;
}

export type ReviewDecisionOutcome = "approved" | "rejected";

export interface ReviewDecisionRequestPayload {
  decision: ReviewDecisionOutcome;
  comment?: string;
}

export interface ReviewDecisionResponse {
  review_id: string;
  audit_event_id: string;
  workspace_id: string;
  decision: ReviewDecisionOutcome;
  comment: string;
  reviewer_user_id: string;
  executed: false;
  created_at: string;
}
