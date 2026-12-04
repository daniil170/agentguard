# Testing

Backend: Pytest unit tests for normalization and every policy, conflict priority, review behavior, unknown actions, immutability and determinism. Integration tests cover validation, auth/workspace scope, persistence, client tampering, idempotent demo seeding (`tests/test_seed.py`), and the end-to-end gateway acceptance flow (`tests/test_acceptance_flow.py`).

Frontend/E2E: Playwright tests cover the Playground smoke test, Live Monitor, Audit Logs, and the critical demo acceptance flow (`tests/demo-acceptance.spec.ts`).

Before claiming readiness, run lint, typecheck, unit tests, integration tests and the key E2E flow. Record command results and measured demo metrics; never invent numbers.

## Latest verified run (`feat/seed-acceptance`)

- Backend: `ruff check .` passed, `mypy app tests` passed (32 files), `pytest -v` passed (30 passed).
- Frontend: `npm run lint` passed, `npm run typecheck` passed, `npm run build` passed, `npm run test:e2e` passed (5 Playwright tests).
- Docker Compose: not verified in this environment (Docker daemon unavailable).
