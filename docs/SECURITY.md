# Security

- Fail closed for unknown critical actions.
- Validate and normalize every request server-side.
- Enforce workspace ownership in backend (`workspace_memberships`) and database policies; never trust `workspace_id` from client payload without membership check.
- Verify Bearer tokens via `SupabaseAuthProvider` (`SUPABASE_URL`, `SUPABASE_ANON_KEY`); production verification requires configured Supabase environment variables.
- Do not execute tool calls in MVP.
- Do not evaluate policy code from the database.
- Mask sensitive values and cap payload size.
- Keep secrets in environment variables; never commit them.
- Use only synthetic demo data.
- Record an audit event for every decision.

AgentGuard only controls requests that pass through its gateway. It is a governance prototype, not a complete cybersecurity product.
