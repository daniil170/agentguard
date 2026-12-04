# Project context

AgentGuard is a hackathon MVP for Arbiter Hacks V1. The goal is a demonstrable vertical slice: tool-call → validation → deterministic policy decision → explanation → audit event → dashboard/playground.

## Fixed decisions

- Communication: Russian; code/UI/public README: English.
- Frontend: Next.js + TypeScript, Tailwind, shadcn/ui, Recharts.
- Backend: Python + FastAPI, Pydantic, SQLAlchemy, PostgreSQL/Supabase.
- Auth: Supabase Auth; deploy target: Vercel + Railway/Render.
- Monorepo, one backend service, no microservices.
- Synthetic resources and dry-run only.
- LLM may explain/demo agent behavior, never make the final security decision.
- P0 before P1/P2/P3.

## Working assumptions

The official hackathon rules, deadline/timezone, submission requirements, and required integrations must be verified from official sources before submission. Do not state unverified claims.
