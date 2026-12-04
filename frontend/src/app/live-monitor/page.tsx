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
  const { accessToken, authBoundary } = useSession();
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
            Live Monitor
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Manual stream of recent gateway evaluations from{" "}
            <code className="font-mono text-cyan-300">
              GET /api/v1/audit-events
            </code>
            .
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={loading}
          className="rounded-md bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {!authBoundary.configured && !accessToken && (
        <div
          role="note"
          className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200"
        >
          {authBoundary.message}
        </div>
      )}

      {loading && (
        <div
          role="status"
          className="rounded-lg border border-slate-800 bg-slate-900 p-6 text-sm text-cyan-300"
        >
          Loading live gateway events...
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-5 text-sm text-rose-200 space-y-1"
        >
          <p className="font-semibold">
            {errorStatus === 401
              ? "Unauthorized (401)"
              : errorStatus === 403
                ? "Access Denied (403)"
                : "Gateway Unavailable"}
          </p>
          <p className="text-xs">{error}</p>
        </div>
      )}

      {!loading && !error && events && events.length === 0 && (
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
          No audit events recorded yet. Run a scenario in Playground and click
          Refresh.
        </div>
      )}

      {!loading && !error && events && events.length > 0 && (
        <ul className="space-y-3" aria-label="Live gateway events">
          {events.map((event) => {
            const isNew = newEventIds.has(event.id);
            return (
              <li
                key={event.id}
                className={`rounded-lg border p-4 transition-colors ${
                  isNew
                    ? "border-cyan-400/70 bg-slate-900 ring-1 ring-cyan-500/30"
                    : "border-slate-800 bg-slate-900/80"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <DecisionBadge decision={event.decision} />
                    {isNew && (
                      <span className="rounded border border-cyan-400/50 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-200">
                        NEW
                      </span>
                    )}
                    <span className="font-mono text-sm font-semibold text-slate-100">
                      {event.tool_name}
                    </span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
                      {event.action}
                    </span>
                  </div>

                  <time
                    dateTime={event.created_at}
                    className="font-mono text-xs text-slate-400"
                  >
                    {formatTimestamp(event.created_at)}
                  </time>
                </div>

                <p className="mt-2.5 text-sm text-slate-200">{event.reason}</p>

                <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-400 font-mono">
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
