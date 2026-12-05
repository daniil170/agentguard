# Deployment Guide (Cloudflare Pages + Google Cloud Run + Supabase)

This document describes the deployment architecture for AgentGuard:

- **Frontend:** Cloudflare Pages (static export from `frontend/out`)
- **Backend:** Google Cloud Run (`backend/Dockerfile`, dynamic `$PORT`)
- **Database & Auth:** Supabase PostgreSQL + Supabase Auth

> Do not commit real credentials, `.env` files, or service-role keys to Git.

---

## 1. Supabase Setup

1. Create a Supabase project.
2. Copy the PostgreSQL connection string (`postgresql+psycopg://...`) as `DATABASE_URL`.
3. In **Authentication → Providers**, enable Email/Password (or your preferred sign-in method).
4. Create a demo user in **Authentication → Users** and copy its `User UID` for `DEMO_USER_ID`.
5. Copy `SUPABASE_URL` and `SUPABASE_ANON_KEY` from **Project Settings → API**.
6. Never expose `SUPABASE_SERVICE_ROLE_KEY` to the frontend.

---

## 2. Environment Variables

### Backend (Cloud Run)

- `DATABASE_URL` — Supabase PostgreSQL URL (`postgresql+psycopg://...`)
- `SUPABASE_URL` — Supabase project URL
- `SUPABASE_ANON_KEY` — Supabase anon key
- `ENVIRONMENT` — `staging` during initial seed, then `production`
- `ALLOW_DEMO_MODE` — `false` (mandatory in production)
- `DEMO_USER_ID` — Supabase demo user `UID` (for staging seed membership)
- `CORS_ORIGINS` — JSON array of allowed frontend origins, e.g. `["https://<your-project>.pages.dev"]`

### Frontend (Cloudflare Pages)

- `NEXT_PUBLIC_API_BASE_URL` — Cloud Run service URL, e.g. `https://agentguard-api-<hash>.run.app`
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon key
- `NEXT_PUBLIC_ALLOW_DEMO_MODE` — `false`

---

## 3. Secrets Management

- Store `DATABASE_URL` and `SUPABASE_ANON_KEY` in **Google Cloud Secret Manager** or Cloud Run environment secrets.
- Never place `SUPABASE_SERVICE_ROLE_KEY` or database passwords in `frontend/` or `NEXT_PUBLIC_*` variables.

---

## 4. Cloud Run Setup (Backend)

Deploy `backend/` from source using Cloud Run's remote build:

```bash
cd backend
gcloud run deploy agentguard-api \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8000 \
  --set-env-vars "ENVIRONMENT=staging,ALLOW_DEMO_MODE=false"
```

*(Configure `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `DEMO_USER_ID`, and `CORS_ORIGINS` via Cloud Run env vars / Secret Manager.)*

---

## 5. Staging Seed (One-Time)

`python -m app.sandbox.seed --demo-seed` refuses to run when `ENVIRONMENT=production`.

Run it **once** against the target database while `ENVIRONMENT=staging` (with `DATABASE_URL` and `DEMO_USER_ID` pointing to your Supabase project):

```bash
cd backend
ENVIRONMENT=staging python -m app.sandbox.seed --demo-seed
```

This idempotently creates `demo-workspace`, `WorkspaceMembership` for `DEMO_USER_ID`, `demo-agent`, 5 synthetic resources, and 3 initial audit events (`allow`, `block`, `review`, all `executed=false`).

---

## 6. Production Switch

After seeding completes, switch Cloud Run to production:

```bash
gcloud run services update agentguard-api \
  --region us-central1 \
  --set-env-vars "ENVIRONMENT=production,ALLOW_DEMO_MODE=false"
```

In `production`:
- `ALLOW_DEMO_MODE` is ignored even if set to `true`; Bearer JWT authentication is strictly enforced.
- `seed --demo-seed` is blocked.

---

## 7. Cloudflare Pages Setup (Frontend)

1. Connect the GitHub repository in **Cloudflare Dashboard → Workers & Pages → Create → Pages**.
2. Set:
   - **Root directory:** `frontend`
   - **Build command:** `npm run build`
   - **Build output directory:** `out`
3. Add `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_ALLOW_DEMO_MODE=false`.
4. Deploy and copy the resulting `https://<your-project>.pages.dev` URL.

---

## 8. CORS Configuration

Update `CORS_ORIGINS` on Cloud Run to match the exact Cloudflare Pages URL:

```bash
gcloud run services update agentguard-api \
  --region us-central1 \
  --set-env-vars 'CORS_ORIGINS=["https://<your-project>.pages.dev"]'
```

---

## 9. Health Checks

Verify the backend is healthy:

```bash
curl -fsS https://<cloud-run-url>/health
curl -fsS https://<cloud-run-url>/api/v1/health
```

Both must return `200 OK`.

---

## 10. Final Demo Checklist

1. Open `https://<your-project>.pages.dev`.
2. Open the header **Auth** popover and sign in with the demo user email/password (when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are configured) or paste a valid Supabase JWT.
3. Run all 5 Playground scenarios (`allow`, `block`, `review`, `block`, `block`) and verify `Executed: false`.
4. Verify Overview, Live Monitor, and Audit Logs display the recorded events.
5. Inspect a `review` event in Audit Logs and test **Approve (dry-run)**.

---

## 11. Rollback Instructions

- **Cloud Run:** List revisions with `gcloud run revisions list --service agentguard-api --region us-central1` and route traffic back to a previous revision:
  ```bash
  gcloud run services update-traffic agentguard-api \
    --region us-central1 \
    --to-revisions <previous-revision>=100
  ```
- **Cloudflare Pages:** In **Cloudflare Pages → Deployments**, select the previous successful deployment and click **Rollback to this deployment**.
