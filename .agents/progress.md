# Development progress

## Current phase

P0 implementation — monorepo bootstrap completed.

## Completed

- [x] Product scope and safety boundaries documented.
- [x] Agent operating rules and reusable prompts added.
- [x] Architecture decision recorded: Next.js + FastAPI + PostgreSQL/Supabase.
- [x] 2026-12-04 (`feat/bootstrap-monorepo`): Monorepo scaffold (`frontend/`, `backend/`, `docker-compose.yml`, `.gitignore`, `.github/workflows/ci.yml`, `README.md`) and FastAPI health foundation (`GET /health`, `GET /api/v1/health`).
  - Checks: `ruff check .` passed, `mypy app tests` passed (13 files), `pytest -v` passed (2/2), `uvicorn` `/health` & `/api/v1/health` returned `200 OK`, `frontend` `npm run lint`, `npm run typecheck`, `npm run build` and `next start` (`/` and `/playground` `200 OK`) passed.
- [x] 2026-12-04 (`feat/policy-engine`): Deterministic Policy Engine (`backend/app/policy_engine/models.py`, `normalizer.py`, `evaluator.py`, `defaults.py`, `__init__.py`) and 11 unit tests (`backend/tests/test_policy_engine.py`).
  - Checks: `ruff check .` passed, `mypy app tests` passed (18 files), `pytest -v` passed (13/13).
- [x] 2026-12-04 (`feat/gateway-audit`): Gateway API (`POST /api/v1/tool-calls`, `GET /api/v1/audit-events`), SQLAlchemy audit persistence (`AuditEvent`, `database.py`), and 8 API integration tests (`backend/tests/test_gateway_api.py`).
  - Checks: `ruff check .` passed, `mypy app tests` passed (24 files), `pytest -q` passed (21 passing tests).

- [x] 2026-12-04 (`feat/auth-workspace`): Bearer token verification via `SupabaseAuthProvider` (`backend/app/core/auth.py`), `WorkspaceMembership` model (`backend/app/models/workspace.py`), workspace authorization (`backend/app/services/workspace.py`), enforced on `POST /api/v1/tool-calls` and `GET /api/v1/audit-events`, plus 6 auth/workspace tests (`backend/tests/test_auth_workspace.py`). Production Supabase verification requires configured `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
  - Checks: `ruff check .` passed, `mypy app tests` passed (28 files), `pytest -q` passed (27 passed).

- [x] 2026-12-04 (`feat/frontend-playground`): Typed API client (`frontend/src/lib/api-client.ts`, `types.ts`), Supabase auth boundary (`frontend/src/lib/auth.ts`, `session-provider.tsx`), dark cybersecurity shell (`app-shell.tsx`, `decision-badge.tsx`), live Overview (`frontend/src/app/page.tsx`), Playground with 5 scenarios (`frontend/src/app/playground/page.tsx`, `scenarios.ts`), and Playwright smoke test (`frontend/tests/playground.spec.ts`).
  - Checks: `npm run lint` passed, `npm run typecheck` passed, `npm run build` passed, `npm run test:e2e` passed (1/1 Playwright smoke test), 5 scenarios verified against `POST /api/v1/tool-calls` (`allow`, `block`, `review`, `block`, `block`, all `executed=False`).

- [x] 2026-12-04 (`feat/audit-monitor`): Live Monitor (`frontend/src/app/live-monitor/page.tsx`) with manual refresh & new-event highlighting, Audit Logs (`frontend/src/app/audit-logs/page.tsx`) with `decision`/`agent_id`/`limit` filters, expandable details, and sensitive-key masking, plus Playwright tests (`frontend/tests/audit-monitor.spec.ts`).
  - Checks: `npm run lint` passed, `npm run typecheck` passed, `npm run build` passed, `npm run test:e2e` passed (4/4 Playwright tests).
- [x] 2026-12-04 (`feat/seed-acceptance`): Sandbox models (`backend/app/models/sandbox.py`), idempotent synthetic demo seed (`backend/app/sandbox/seed.py`), seed/production-guard tests (`backend/tests/test_seed.py`), backend acceptance flow tests (`backend/tests/test_acceptance_flow.py`), and Playwright critical demo acceptance test (`frontend/tests/demo-acceptance.spec.ts`).
  - Checks: backend `ruff check .` passed, `mypy app tests` passed (32 files), `pytest -v` passed (30 passed); frontend `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:e2e` (5 passed) passed. Docker Compose not verified (Docker daemon unavailable).
- [x] 2026-12-04 (`feat/review-decision-flow`): P1 Review approve/reject flow (`backend/app/models/review.py`, `backend/app/schemas/review.py`, `backend/app/api/reviews.py`, `backend/tests/test_reviews_api.py`, `frontend/src/app/audit-logs/page.tsx`, `frontend/tests/review-flow.spec.ts`).
  - Checks: backend `ruff check .`, `mypy app tests` (36 files), `pytest -v` (33 passed); frontend `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:e2e` (6 passed).
- [x] 2026-12-04 (`feat/product-polish`): Development-only demo mode (`ALLOW_DEMO_MODE=true` only when `ENVIRONMENT=development`, disabled in production) and security-product UI polish across `app-shell.tsx`, Overview (`page.tsx`), and Playground (`playground/page.tsx`).
  - Checks: backend `ruff check .`, `mypy app tests` (36 files), `pytest -v` (34 passed); frontend `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:e2e` (6 passed).
- [x] 2026-12-04 (`feat/visual-redesign-v2`): Full UI/UX redesign and final polish: Gate SVG logo/favicon (`icon.svg`), Light/Dark/System themes, collapsible sidebar with `localStorage` persistence & tooltips, header Auth Popover, rebuilt Overview/Playground (collapsible `Input payload`)/Policies/Live Monitor/Audit Logs (`Reason` tooltips + sr-only), and Dark theme verification via 8 screenshots.
  - Checks: frontend `npm run lint`, `npm run typecheck`, `npm run build`, `CI=1 npm run test:e2e` (12 passed); backend `ruff check .`, `mypy app tests` (36 files), `pytest -v` (34 passed).

## Next task

Implement P1 policy editor with enum-based forms or export/search enhancements.

## Active risks

- Official hackathon rules/deadline still require verification.
- No implementation metrics exist yet.
- Production deployment and public release require explicit approval.

## Update rule

After each completed task record date, branch, summary, checks, changed files and next task. Do not mark work complete without evidence.

## 2026-12-05 — Public Landing Page & Supabase Auth (P1)
- Added public landing page at `/` explaining AgentGuard, deterministic policy gateway, `ALLOW / BLOCK / REVIEW`, audit trail, workspace isolation, and dry-run/synthetic data.
- Moved Overview dashboard from `/` to `/app` while preserving `/playground`, `/live-monitor`, `/audit-logs`, and `/policies`.
- Added `/auth` page and header Auth popover integration with `@supabase/supabase-js` (`signInWithPassword`, `signUp`, `signOut`, session persistence, and automatic Bearer JWT forwarding).
- Added E2E tests in `frontend/tests/landing-and-auth.spec.ts` and updated `docs/DEPLOYMENT.md` and `README.md`.
