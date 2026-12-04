# UI/UX

English, dark-first enterprise security dashboard (`#0B0F17` / `#111622` graphite/navy foundation, cyan primary accent, amber warning accent). Use high contrast, keyboard navigation, semantic labels, and text/icons in addition to color for decisions.

Screens: Overview (with primary "Run a controlled tool call" action), Policies, Live Monitor, Audit Logs (with human review approve/reject dry-run controls), Playground (`Input → Policy Evaluation → Decision` with "Why this was allowed/blocked/sent for review" explanation).

Frontend displays the synthetic-data safety notice (`Demo uses synthetic data. Do not enter secrets.`), surfaces `Development demo mode` when `NEXT_PUBLIC_ALLOW_DEMO_MODE=true`, and surfaces an explicit authentication boundary banner when Supabase env vars are not configured. Live Monitor provides manual refresh with new-event highlighting; Audit Logs supports filtering by decision, `agent_id`, and `limit`, plus expandable details with client-side sensitive-key masking.
