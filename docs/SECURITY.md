# Security

- Fail closed for unknown critical actions.
- Validate and normalize every request server-side.
- Enforce workspace ownership in backend and database policies.
- Do not execute tool calls in MVP.
- Do not evaluate policy code from the database.
- Mask sensitive values and cap payload size.
- Keep secrets in environment variables; never commit them.
- Use only synthetic demo data.
- Record an audit event for every decision.

AgentGuard only controls requests that pass through its gateway. It is a governance prototype, not a complete cybersecurity product.
