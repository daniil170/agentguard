# Security

- Fail closed for unknown critical actions.
- Validate and normalize every request server-side.
- Enforce workspace ownership in backend (`workspace_memberships`) and database policies; never trust `workspace_id` from client payload without membership check.
- Verify Bearer tokens via `SupabaseAuthProvider` (`SUPABASE_URL`, `SUPABASE_ANON_KEY`); production verification requires configured Supabase environment variables.
- Local development demo mode (`ALLOW_DEMO_MODE=true`) works ONLY when `ENVIRONMENT=development` and maps unauthenticated requests to the fixed synthetic `demo-user`; it is completely disabled in `production` and never accepts arbitrary user IDs.
- Do not execute tool calls in MVP.
- Do not evaluate policy code from the database.
- Mask sensitive values and cap payload size.
- Keep secrets in environment variables; never commit them.
- Use only synthetic demo data.
- Demo seeding (`python -m app.sandbox.seed --demo-seed`) requires explicit opt-in and refuses to run when `ENVIRONMENT=production`.
- Record an audit event for every decision.

AgentGuard only controls requests that pass through its gateway. It is a governance prototype, not a complete cybersecurity product.
