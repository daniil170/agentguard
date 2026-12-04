# Testing

Backend: Pytest unit tests for normalization and every policy, conflict priority, review behavior, unknown actions, immutability and determinism. Integration tests cover validation, auth/workspace scope, persistence and client tampering. Frontend/E2E: Playwright for the critical demo path.

Before claiming readiness, run lint, typecheck, unit tests, integration tests and the key E2E flow. Record command results and measured demo metrics; never invent numbers.
