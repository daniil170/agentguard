"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DecisionBadge } from "@/components/decision-badge";
import { useSession } from "@/components/session-provider";
import { ApiError, evaluateToolCall, fetchAuditEvents } from "@/lib/api-client";
import { PLAYGROUND_SCENARIOS } from "@/lib/scenarios";
import type { AuditEventItem } from "@/lib/types";

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toISOString().slice(11, 19) + " UTC";
}

export default function OverviewPage() {
  const { accessToken, setAuthPopoverOpen } = useSession();
  const [events, setEvents] = useState<AuditEventItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [seedingSamples, setSeedingSamples] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    setErrorStatus(null);
    try {
      const data = await fetchAuditEvents({ limit: 20 }, accessToken || null);
      setEvents(data.items);
    } catch (err) {
      setEvents(null);
      if (err instanceof ApiError) {
        setError(err.detail);
        setErrorStatus(err.status);
      } else {
        setError("Unable to load audit events from AgentGuard Gateway.");
        setErrorStatus(0);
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
            setError("Unable to load audit events from AgentGuard Gateway.");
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
  }, [accessToken]);

  async function handleRunSampleScenarios() {
    setSeedingSamples(true);
    setError(null);
    try {
      for (const scenario of PLAYGROUND_SCENARIOS.slice(0, 3)) {
        await evaluateToolCall(scenario.payload, accessToken || null);
      }
      await loadEvents();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
        setErrorStatus(err.status);
      } else {
        setError("Unable to run sample scenarios.");
        setErrorStatus(0);
      }
    } finally {
      setSeedingSamples(false);
    }
  }

  const totalCount = events?.length ?? 0;
  const allowedCount =
    events?.filter((e) => e.decision === "allow").length ?? 0;
  const blockedCount =
    events?.filter((e) => e.decision === "block").length ?? 0;
  const reviewCount =
    events?.filter((e) => e.decision === "review").length ?? 0;
  const highRiskCount =
    events?.filter((e) => e.risk === "high" || e.risk === "critical").length ??
    0;
  const latestEvent = events && events.length > 0 ? events[0] : null;

  return (
    <div className="space-y-6">
      {/* 1. Top working bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <p className="text-xs text-[var(--text-secondary)]">
            Workspace / <span className="font-mono">demo-workspace</span>
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Overview
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            What is happening with agent actions right now?
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadEvents()}
            disabled={loading}
            className="h-9 rounded border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
          <Link
            href="/playground"
            className="inline-flex h-9 items-center rounded bg-[var(--primary-action)] px-4 text-xs font-medium text-[var(--primary-action-text)] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
          >
            Run a controlled tool call
          </Link>
        </div>
      </div>

      {/* Compact inline status when backend unavailable */}
      {error && errorStatus !== 401 && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border)] bg-[var(--bg-card)] px-4 py-2.5 text-xs"
        >
          <span style={{ color: "var(--decision-block)" }}>
            <strong className="font-semibold">Gateway Unavailable:</strong>{" "}
            {error}
          </span>
          <Link
            href="/playground"
            className="font-medium text-[var(--system-accent)] hover:underline"
          >
            Open Playground →
          </Link>
        </div>
      )}

      {/* 2. Hero section: value proposition + compact latest decision */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-md border border-[var(--border)] bg-[var(--bg-card)] p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Deterministic policy gate before tool execution
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Every tool call is validated, evaluated against workspace rules,
              and persisted as an immutable audit record. Tools never execute
              live in MVP.
            </p>
          </div>
          <p className="mt-4 text-xs text-[var(--text-secondary)]">
            Fail-closed on unknown actions · Workspace-scoped isolation
          </p>
        </div>

        <div className="lg:col-span-5 rounded-md border border-[var(--border)] bg-[var(--bg-card)] p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Latest decision
            </span>
            {latestEvent && <DecisionBadge decision={latestEvent.decision} />}
          </div>

          {loading ? (
            <p className="mt-3 text-sm text-[var(--text-secondary)]">
              Loading latest gateway activity...
            </p>
          ) : latestEvent ? (
            <div className="mt-3 space-y-1">
              <p className="font-mono text-xs font-medium text-[var(--text-primary)]">
                {latestEvent.tool_name} ({latestEvent.action})
              </p>
              <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                {latestEvent.reason}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-xs text-[var(--text-secondary)]">
              No gateway decision recorded yet. Run a controlled simulation in
              Playground.
            </p>
          )}
        </div>
      </section>

      {/* 401 state */}
      {!loading && errorStatus === 401 ? (
        <section className="rounded-md border border-[var(--border)] bg-[var(--bg-card)] p-8 text-center space-y-3">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Authentication required
          </h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Configure a Session Bearer token to load live workspace audit
            events, or enable local development demo mode.
          </p>
          <div className="pt-1 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setAuthPopoverOpen(true)}
              className="h-9 rounded bg-[var(--primary-action)] px-4 text-xs font-medium text-[var(--primary-action-text)] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
            >
              Configure Bearer Token
            </button>
            <Link
              href="/playground"
              className="inline-flex h-9 items-center rounded border border-[var(--border)] px-4 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Open Playground
            </Link>
          </div>
        </section>
      ) : !loading && events && events.length === 0 ? (
        /* Empty workspace state */
        <section className="rounded-md border border-[var(--border)] bg-[var(--bg-card)] p-8 text-center space-y-3">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Workspace has no audit events yet
          </h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-lg mx-auto">
            Run 3 synthetic sample scenarios (Allow, Block, Review) to populate
            your workspace audit trail or test individual calls in Playground.
          </p>
          <div className="pt-1 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={seedingSamples}
              onClick={() => void handleRunSampleScenarios()}
              className="h-9 rounded bg-[var(--primary-action)] px-4 text-xs font-medium text-[var(--primary-action-text)] hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
            >
              {seedingSamples ? "Running scenarios..." : "Run 3 sample scenarios"}
            </button>
            <Link
              href="/playground"
              className="inline-flex h-9 items-center rounded border border-[var(--border)] px-4 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Open Playground
            </Link>
          </div>
        </section>
      ) : (
        <>
          {/* 3. Compact horizontal KPI strip */}
          <section
            aria-label="Gateway decision statistics"
            className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] rounded-md border border-[var(--border)] bg-[var(--bg-card)]"
          >
            {[
              { label: "Total requests", value: totalCount },
              { label: "Allowed", value: allowedCount },
              { label: "Blocked", value: blockedCount },
              { label: "Pending review", value: reviewCount },
            ].map((item) => (
              <div key={item.label} className="p-5">
                <p className="text-xs text-[var(--text-secondary)]">
                  {item.label}
                </p>
                <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
                  {loading ? "0" : events ? item.value : "0"}
                </p>
              </div>
            ))}
          </section>

          {/* 4. Recent audit activity + Decision and risk summary */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 rounded-md border border-[var(--border)] bg-[var(--bg-card)]">
              <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Recent audit activity
                </h2>
                <Link
                  href="/audit-logs"
                  className="text-xs font-medium text-[var(--system-accent)] hover:underline"
                >
                  View all audit logs
                </Link>
              </div>

              {loading ? (
                <p className="p-5 text-xs text-[var(--text-secondary)]">
                  Loading recent audit events...
                </p>
              ) : !events ? (
                <p className="p-5 text-xs text-[var(--text-secondary)]">
                  Audit events are unavailable while the gateway is offline.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border)]">
                  {events.slice(0, 6).map((event) => (
                    <div
                      key={event.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-medium text-[var(--text-primary)]">
                            {event.tool_name}
                          </span>
                          <span className="text-[var(--text-secondary)]">
                            {event.action} · {event.resource_type}/
                            {event.resource_id}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[var(--text-secondary)]">
                          {event.reason}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <time
                          dateTime={event.created_at}
                          className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]"
                        >
                          {formatTime(event.created_at)}
                        </time>
                        <DecisionBadge decision={event.decision} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-4 rounded-md border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-4">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Decision and risk summary
              </h2>
              {!events || events.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  No data available
                </p>
              ) : (
                <dl className="space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                    <dt className="text-[var(--text-secondary)]">Allowed</dt>
                    <dd
                      className="font-semibold tabular-nums"
                      style={{ color: "var(--decision-allow)" }}
                    >
                      {allowedCount}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                    <dt className="text-[var(--text-secondary)]">Blocked</dt>
                    <dd
                      className="font-semibold tabular-nums"
                      style={{ color: "var(--decision-block)" }}
                    >
                      {blockedCount}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                    <dt className="text-[var(--text-secondary)]">
                      Pending review
                    </dt>
                    <dd
                      className="font-semibold tabular-nums"
                      style={{ color: "var(--decision-review)" }}
                    >
                      {reviewCount}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[var(--text-secondary)]">
                      High / Critical risk
                    </dt>
                    <dd className="font-semibold tabular-nums text-[var(--text-primary)]">
                      {highRiskCount === 0
                        ? "No high-risk events"
                        : highRiskCount}
                    </dd>
                  </div>
                </dl>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
