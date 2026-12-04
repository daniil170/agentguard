# UI/UX

English, dark-first enterprise cybersecurity dashboard. Use high contrast, keyboard navigation, semantic labels, and text/icons in addition to color for decisions.

Screens: Overview, Policies, Live Monitor, Audit Logs, Playground. Prefer a unified design system and restrained motion. Playground scenarios: safe read, protected delete, financial transfer, external data leak, unknown tool.

Frontend displays the synthetic-data safety notice (`Demo uses synthetic data. Do not enter secrets.`) and surfaces an explicit authentication boundary banner when Supabase env vars are not configured. Live Monitor provides manual refresh with new-event highlighting; Audit Logs supports filtering by decision, `agent_id`, and `limit`, plus expandable details with client-side sensitive-key masking.
