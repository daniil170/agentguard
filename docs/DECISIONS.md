# Architecture decisions

## ADR-001: FastAPI backend

Use an independent Python/FastAPI service because policy evaluation and agent-tool governance are backend domain capabilities, not UI-only logic.

## ADR-002: Monorepo, not microservices

One frontend and one backend minimize delivery risk for the hackathon while preserving a clean service boundary.

## ADR-003: Deterministic decisions

Security decisions must be reproducible and testable; LLM output cannot be authoritative.
