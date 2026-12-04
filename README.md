# AgentGuard

AgentGuard is a lightweight governance gateway for AI-agent tool calls. It evaluates each request with deterministic policies and returns `allow`, `block`, or `review`, explains the decision, and records an audit event.

The MVP uses synthetic data and dry-run operations only. It does not claim to stop bypasses, host compromise, all prompt injection, or actions that do not pass through the gateway.

## Repository

- `frontend/` — Next.js, TypeScript, Tailwind CSS and shadcn/ui dashboard.
- `backend/` — FastAPI, Pydantic, SQLAlchemy and deterministic policy engine.
- `docs/` — project context, architecture and operating decisions.
- `.agents/` — progress tracking and reusable implementation prompts.

## Local development

Copy `.env.example` to `.env` if needed and never commit real secrets or production credentials.

### 1. Local PostgreSQL (optional at bootstrap)

```bash
docker compose up -d postgres
```

### 2. Backend (`FastAPI`)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -e ".[dev]"
python -m app.sandbox.seed --demo-seed
uvicorn app.main:app --reload --port 8000
```

Health endpoints:
- `GET http://localhost:8000/health`
- `GET http://localhost:8000/api/v1/health`

Backend checks:

```bash
ruff check .
mypy app tests
pytest
```

### 3. Frontend (`Next.js`)

```bash
cd frontend
npm install
npm run dev
```

Frontend checks:

```bash
npm run lint
npm run typecheck
npm run build
```

## Demo scenarios

Safe read → `allow`; protected delete → `block`; financial transfer → `review`; external confidential-data leak → `block`; unknown tool → fail-closed.
