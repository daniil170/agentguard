import type {
  AuditEventListResponse,
  ReviewDecisionRequestPayload,
  ReviewDecisionResponse,
  ToolCallRequestPayload,
  ToolCallResponse,
} from "@/lib/types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "") ||
  "http://localhost:8000";

export class ApiError extends Error {
  readonly status: number;
  readonly detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

function mapHttpError(status: number, rawDetail?: string): string {
  switch (status) {
    case 400:
      return rawDetail || "Invalid request payload (400).";
    case 401:
      return "Authentication required (401): missing or invalid Bearer token.";
    case 403:
      return "Workspace access denied (403): you are not authorized for this workspace.";
    case 409:
      return "Human review action required (409) before proceeding.";
    case 500:
      return "Gateway internal server error (500). Please try again.";
    case 503:
      return rawDetail || "Authentication provider unavailable (503).";
    default:
      return rawDetail || `Unexpected gateway error (${status}).`;
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (accessToken && accessToken.trim().length > 0) {
    headers.set("Authorization", `Bearer ${accessToken.trim()}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      0,
      `Unable to reach AgentGuard Gateway at ${API_BASE_URL}. Ensure the backend server is running.`,
    );
  }

  if (!response.ok) {
    let rawDetail: string | undefined;
    try {
      const errBody = (await response.json()) as { detail?: unknown };
      if (typeof errBody.detail === "string") {
        rawDetail = errBody.detail;
      }
    } catch {
      rawDetail = undefined;
    }
    throw new ApiError(response.status, mapHttpError(response.status, rawDetail));
  }

  return (await response.json()) as T;
}

export async function evaluateToolCall(
  payload: ToolCallRequestPayload,
  accessToken?: string | null,
): Promise<ToolCallResponse> {
  return requestJson<ToolCallResponse>(
    "/api/v1/tool-calls",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    accessToken,
  );
}

export interface FetchAuditEventsParams {
  workspaceId?: string;
  decision?: string;
  agentId?: string;
  limit?: number;
}

export async function fetchAuditEvents(
  params: FetchAuditEventsParams = {},
  accessToken?: string | null,
): Promise<AuditEventListResponse> {
  const search = new URLSearchParams();
  if (params.workspaceId) search.set("workspace_id", params.workspaceId);
  if (params.decision) search.set("decision", params.decision);
  if (params.agentId) search.set("agent_id", params.agentId);
  if (params.limit) search.set("limit", String(params.limit));

  const qs = search.toString();
  const path = qs ? `/api/v1/audit-events?${qs}` : "/api/v1/audit-events";
  return requestJson<AuditEventListResponse>(path, { method: "GET" }, accessToken);
}

export async function submitReviewDecision(
  auditEventId: string,
  payload: ReviewDecisionRequestPayload,
  accessToken?: string | null,
): Promise<ReviewDecisionResponse> {
  return requestJson<ReviewDecisionResponse>(
    `/api/v1/reviews/${encodeURIComponent(auditEventId)}/decision`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    accessToken,
  );
}
