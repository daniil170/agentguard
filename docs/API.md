# API contract

## POST `/api/v1/tool-calls`

Request fields (`snake_case` JSON): `workspace_id`, `agent_id`, `tool_name`, `action`, `resource` (`type`, `id`, `tags`), `requested_scope`, `data_class`, optional `amount`, `currency`, `dry_run`, and `metadata`.

Response fields (`snake_case` JSON): `request_id`, `decision`, `reason`, `matched_policy_ids`, `risk`, `executed` (always false in MVP), and `audit_event_id`.

Errors: 400 invalid input, 401 unauthenticated, 403 workspace denied, 409 review action required, 500 internal error. Never return secrets or full confidential payloads.

Other endpoints: `GET /api/v1/audit-events`; P1 `POST /api/v1/reviews/{id}/decision`.

Authentication: `POST /api/v1/tool-calls` and `GET /api/v1/audit-events` require `Authorization: Bearer <token>` verified via `SupabaseAuthProvider` (or `401` on missing/invalid token) and workspace membership (`403` on unauthorized workspace).
