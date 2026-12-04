# API contract

## POST `/api/v1/tool-calls`

Request fields: `workspaceId`, `agentId`, `toolName`, `action`, `resource`, `requestedScope`, `dataClass`, optional `amount`, `currency`, `dryRun`, and `metadata`.

Response fields: `requestId`, `decision`, `reason`, `matchedPolicyIds`, `risk`, `executed` (always false in MVP), and `auditEventId`.

Errors: 400 invalid input, 401 unauthenticated, 403 workspace denied, 409 review action required, 500 internal error. Never return secrets or full confidential payloads.

Other endpoints: `GET /api/v1/audit-events`; P1 `POST /api/v1/reviews/{id}/decision`.
