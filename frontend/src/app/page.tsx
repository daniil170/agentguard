"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DecisionBadge } from "@/components/decision-badge";
import { useSession } from "@/components/session-provider";
import { ApiError, fetchAuditEvents } from "@/lib/api-client";
import type { AuditEventItem } from "@/lib/types";

export default function OverviewPage() {
  const { accessToken, authBoundary } = useSession();
  const [events, setEvents] = useState<AuditEventItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAuditEvents({ limit: 20 }, accessToken || null);
      setEvents(data.items);
    } catch (err) {
      setEvents(null);
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Unable to load audit events from AgentGuard Gateway.");
      }
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    let cancelled = false;
    fetchAuditEvents({ limit: 20 }, accessToken || null)
      .then((data) => {
        if (!cancelled) {
          setEvents(data.items);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setEvents(null);
          if (err instanceof ApiError) {
            setError(err.detail);
          } else {
            setError("Unable to load audit events from AgentGuard Gateway.");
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
  }, [accessToken]);

  const totalCount = events ? events.length : null;
  const allowedCount = events
    ? events.filter((e) => e.decision === "allow").length
    : null;
  const blockedCount = events
    ? events.filter((e) => e.decision === "block").length
    : null;
  const reviewCount = events
    ? events.filter((e) => e.decision === "review").length
    : null;

  const stats = [
    { label: "Total Requests", value: totalCount },
    { label: "Allowed", value: allowedCount },
    { label: "Blocked", value: blockedCount },
    { label: "Pending Review", value: reviewCount },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
            Overview
          </h1>
          <p className="mt-1 text-sm text-slate-300 max-w-2xl">
            Deterministic policy gateway for AI-agent tool calls. Every request
            is validated, evaluated against workspace rules, and recorded
            without live execution.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadEvents()}
            disabled={loading}
            className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
          <Link
            href="/playground"
            className="rounded-md bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            Run a controlled tool call
          </Link>
        </div>
      </div>

      {!authBoundary.configured && !accessToken && (
        <div
          role="note"
          className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200"
        >
          {authBoundary.message}
        </div>
      )}

      <section
        aria-label="Gateway decision statistics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {stats.map((card) => (
          <div
            key={card.label}
            className="rounded-lg border border-slate-800 bg-slate-900 p-4"
          >
            <p className="text-xs font-medium text-slate-400">{card.label}</p>
            <p className="mt-2 text-2xl font-semibold font-mono text-slate-100">
              {loading ? "..." : card.value !== null ? card.value : "—"}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-lg border border-slate-800 bg-slate-900 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-slate-200">
          Recent Audit Events
        </h2>

        {loading && (
          <p className="text-sm text-cyan-300" role="status">
            Loading audit events from Gateway...
          </p>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="rounded-md border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200"
          >
            <p className="font-semibold">Unable to load statistics</p>
            <p className="mt-1">{error}</p>
          </div>
        )}

        {!loading && !error && events && events.length === 0 && (
          <p className="text-sm text-slate-400">
            No audit events recorded yet for your authorized workspace. Run a
            scenario in the{" "}
            <Link href="/playground" className="text-cyan-300 underline">
              Playground
            </Link>
            .
          </p>
        )}

        {!loading && !error && events && events.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="py-2 pr-4 font-medium">Decision</th>
                  <th className="py-2 pr-4 font-medium">Tool</th>
                  <th className="py-2 pr-4 font-medium">Action</th>
                  <th className="py-2 pr-4 font-medium">Workspace</th>
                  <th className="py-2 pr-4 font-medium">Risk</th>
                  <th className="py-2 font-medium">Request ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {events.map((event) => (
                  <tr key={event.id} className="text-slate-200">
                    <td className="py-2.5 pr-4">
                      <DecisionBadge decision={event.decision} />
                    </td>
                    <td className="py-2.5 pr-4 font-mono">{event.tool_name}</td>
                    <td className="py-2.5 pr-4 font-mono">{event.action}</td>
                    <td className="py-2.5 pr-4 font-mono">
                      {event.workspace_id}
                    </td>
                    <td className="py-2.5 pr-4 uppercase font-mono">
                      {event.risk}
                    </td>
                    <td className="py-2.5 font-mono text-slate-400">
                      {event.request_id}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
