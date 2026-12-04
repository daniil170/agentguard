# Architecture

```text
Next.js UI / Playground
        |
        v
FastAPI Gateway
  auth + workspace scope
  Pydantic validation/normalization
  deterministic Policy Engine (pure Python)
  audit persistence via SQLAlchemy
        |
        v
PostgreSQL / Supabase
```

The policy engine must be a pure, deterministic module with no network calls. The gateway never executes the requested tool; it returns a decision and writes an audit event. Data access is server-side and scoped by authenticated workspace. Keep domain logic independent from FastAPI so it can be unit tested directly.
