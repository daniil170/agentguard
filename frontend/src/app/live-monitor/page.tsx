"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DecisionBadge } from "@/components/decision-badge";
import { useSession } from "@/components/session-provider";
import { ApiError, fetchAuditEvents } from "@/lib/api-client";
import type { AuditEventItem } from "@/lib/types";

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toISOString().replace("T", " ").slice(0, 19) + " UTC";
}

export default function LiveMonitorPage() {
  const { accessToken, setAuthPopoverOpen } = useSession();
  const [events, setEvents] = useState<AuditEventItem[] | null>(null);
  const [newEventIds, setNewEventIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const hasLoadedOnceRef = useRef(false);

  const applyFetchedEvents = useCallback((items: AuditEventItem[]) => {
    if (hasLoadedOnceRef.current) {
      const freshIds = new Set<string>();
      for (const item of items) {
        if (!seenIdsRef.current.has(item.id)) {
          freshIds.add(item.id);
        }
      }
      setNewEventIds(freshIds);
    } else {
      hasLoadedOnceRef.current = true;
      setNewEventIds(new Set());
    }

    for (const item of items) {
      seenIdsRef.current.add(item.id);
    }
    setEvents(items);
  }, []);

  const handleRefresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    setErrorStatus(null);
    try {
      const data = await fetchAuditEvents({ limit: 25 }, accessToken || null);
      applyFetchedEvents(data.items);
    } catch (err) {
      setEvents(null);
      if (err instanceof ApiError) {
        setError(err.detail);
        setErrorStatus(err.status);
      } else {
        setError("Unable to reach AgentGuard Gateway.");
        setErrorStatus(0);
      }
    } finally {
      setLoading(false);
    }
  }, [accessToken, applyFetchedEvents]);

  useEffect(() => {
    let cancelled = false;
    fetchAuditEvents({ limit: 25 }, accessToken || null)
      .then((data) => {
        if (!cancelled) {
          applyFetchedEvents(data.items);
          setError(null);
          setErrorStatus(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setEvents(null);
          if (err instanceof ApiError) {
            setError(err.detail);
            setErrorStatus(err.status);
          } else {
            setError("Unable to reach AgentGuard Gateway.");
            setErrorStatus(0);
          }
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [accessToken, applyFetchedEvents]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <p className="text-xs text-[var(--text-secondary)]">
            Workspace / Live Monitor
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Live Monitor
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Manual stream of recent gateway evaluations from{" "}
            <code className="font-mono text-xs text-[var(--system-accent)]">
              GET /api/v1/audit-events
            </code>
            .
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={loading}
          className="h-9 rounded bg-[var(--primary-action)] px-4 text-xs font-medium text-[var(--primary-action-text)] hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--system-accent)]"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {loading && (
        <div
          role="status"
          className="rounded-md border border-[var(--border)] bg-[var(--bg-card)] p-5 text-sm text-[var(--system-accent)]"
        >
          Loading live gateway events...
        </div>
      )}

      {!loading && error && errorStatus === 401 && (
        <section className="rounded-md border border-[var(--border)] bg-[var(--bg-card)] p-8 text-center space-y-3">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Authentication required
          </h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Attach a Session Bearer token to stream workspace audit events.
          </p>
          <button
            type="button"
            onClick={() => setAuthPopoverOpen(true)}
            className="h-9 rounded bg-[var(--primary-action)] px-4 text-xs font-medium text-[var(--primary-action-text)] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
          >
            Configure Bearer Token
          </button>
        </section>
      )}

      {!loading && error && errorStatus !== 401 && (
        <div
          role="alert"
          className="rounded border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3 text-xs space-y-0.5"
        >
          <p className="font-semibold" style={{ color: "var(--decision-block)" }}>
            {errorStatus === 403 ? "Access Denied (403)" : "Gateway Unavailable"}
          </p>
          <p className="text-[var(--text-secondary)]">{error}</p>
        </div>
      )}

      {!loading && !error && events && events.length === 0 && (
        <div className="rounded-md border border-[var(--border)] bg-[var(--bg-card)] p-6 text-sm text-[var(--text-secondary)]">
          No audit events recorded yet. Run a scenario in Playground and click
          Refresh.
        </div>
      )}

      {!loading && !error && events && events.length > 0 && (
        <ul
          className="divide-y divide-[var(--border)] rounded-md border border-[var(--border)] bg-[var(--bg-card)]"
          aria-label="Live gateway events"
        >
          {events.map((event) => {
            const isNew = newEventIds.has(event.id);
            return (
              <li
                key={event.id}
                className={`px-5 py-4 transition-colors ${
                  isNew ? "bg-[var(--bg-subtle)]" : "hover:bg-[var(--bg-subtle)]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <DecisionBadge decision={event.decision} />
                    {isNew && (
                      <span className="rounded border border-[var(--border)] bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--system-accent)]">
                        NEW
                      </span>
                    )}
                    <span className="font-mono text-sm font-medium text-[var(--text-primary)]">
                      {event.tool_name}
                    </span>
                    <span className="rounded border border-[var(--border)] bg-[var(--bg-canvas)] px-2 py-0.5 font-mono text-xs text-[var(--text-secondary)]">
                      {event.action}
                    </span>
                    <span className="font-mono text-xs text-[var(--text-secondary)]">
                      {event.resource_type}/{event.resource_id}
                    </span>
                  </div>

                  <time
                    dateTime={event.created_at}
                    className="font-mono text-xs tabular-nums text-[var(--text-secondary)]"
                  >
                    {formatTimestamp(event.created_at)}
                  </time>
                </div>

                <p className="mt-2 text-sm text-[var(--text-primary)]">
                  {event.reason}
                </p>

                <div className="mt-2 flex flex-wrap gap-4 text-xs text-[var(--text-secondary)] font-mono">
                  <span>risk: {event.risk.toUpperCase()}</span>
                  <span>agent: {event.agent_id}</span>
                  <span>workspace: {event.workspace_id}</span>
                  <span>executed: {String(event.executed)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
