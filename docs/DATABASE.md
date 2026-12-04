# Database

Use PostgreSQL with SQLAlchemy models (SQLite supported for isolated tests). Implemented tables: `workspaces`, `workspace_memberships`, `agents`, `synthetic_resources`, `audit_events`. Planned P1 tables: `policies`, `reviews`.

Store only minimal request metadata. Server-generated decision, matched policy IDs and audit timestamps must not be client-controlled. Every query is scoped to the authenticated workspace. Add indexes only for implemented filters (`workspace_id`, decision, agent, created_at).
