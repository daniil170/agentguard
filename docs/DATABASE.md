# Database

Use PostgreSQL with SQLAlchemy migrations. Core tables: `workspaces`, `workspace_memberships`, `agents`, `policies`, `audit_events`, `reviews`, `synthetic_resources`.

Store only minimal request metadata. Server-generated decision, matched policy IDs and audit timestamps must not be client-controlled. Every query is scoped to the authenticated workspace. Add indexes only for implemented filters (`workspace_id`, decision, agent, created_at).
