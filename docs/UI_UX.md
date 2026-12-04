# UI/UX

English, calm enterprise governance UI supporting **Light**, **Dark**, and **System** themes via CSS variables (`#F5F5F7`/`#FFFFFF` in Light, `#0B0D11`/`#13161D` in Dark), with a geometric Gate logo/favicon (`frontend/src/app/icon.svg`), `Geist Sans` for UI copy, and `Geist Mono` for technical identifiers (`request_id`, `audit_event_id`, `policy_id`, `tool_name`, JSON payloads).

Semantic decision colors (`Allow`, `Block`, `Review`) are always paired with symbols (`✓`, `✕`, `!`), text, and accessible `aria-label`s.

## Navigation & Layout

- **Collapsible sidebar:** smoothly toggles between expanded (`w-56`, workspace switcher `demo-workspace · sandbox`, icons + labels) and collapsed (`w-16`, Gate mark + icon navigation + tooltips) with state persisted in `localStorage` and mobile drawer support.
- **Header:** breadcrumb context, quiet synthetic/dry-run disclaimers, `Light / Dark / System` theme switcher, `Development demo mode` indicator (when `NEXT_PUBLIC_ALLOW_DEMO_MODE=true`), and a compact `Auth` status button opening the in-memory Session Bearer JWT popover.

## Screens

- **Overview:** `What is happening with agent actions right now?`, primary `Run a controlled tool call` CTA, hero + latest decision summary, horizontal KPI strip, recent audit activity, decision & risk summary (`No high-risk events` / `No data available` empty states), and empty-workspace `Run 3 sample scenarios` action.
- **Playground:** flat scenario list on the left, unified inspector on the right with `1. Tool call → 2. Policy check → 3. Decision → 4. Audit` stepper, single `Run scenario` action, prominent decision & explanation card, matched policies, and collapsible `Show payload` / `Hide payload` viewer.
- **Policies:** read-only table of built-in deterministic rules (`Built-in · Read-only in MVP`).
- **Live Monitor & Audit Logs:** centered `401` `Authentication required` state with `Configure Bearer Token`, compact inline `Gateway Unavailable` errors, uniform `h-9` filter toolbar (`Apply`, `Reset`), compact table rows with truncated `Reason` tooltips + screen-reader text, expandable details with sensitive-key masking, and dry-run human review controls.
