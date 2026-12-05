"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { DecisionBadge } from "@/components/decision-badge";
import { useSession } from "@/components/session-provider";
import {
  ApiError,
  fetchAuditEvents,
  submitReviewDecision,
} from "@/lib/api-client";
import type {
  AuditEventItem,
  ReviewDecisionOutcome,
  ReviewDecisionResponse,
} from "@/lib/types";

const SENSITIVE_KEY_PATTERN = /(secret|token|password|key|auth|credential)/i;

function maskMetadataSummary(
  summary: Record<string, unknown>,
  dataClass: string,
): Record<string, unknown> {
  if (dataClass === "confidential" || dataClass === "restricted") {
    return {
      redacted: true,
      keys: Object.keys(summary).sort(),
    };
  }

  const masked: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(summary)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) {
      masked[k] = "[REDACTED]";
    } else {
      masked[k] = v;
    }
  }
  return masked;
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toISOString().replace("T", " ").slice(0, 19) + " UTC";
}

export default function AuditLogsPage() {
  const { accessToken, setAuthPopoverOpen } = useSession();
  const [decisionFilter, setDecisionFilter] = useState("");
  const [agentFilter, setAgentFilter] = useState("");
  const [limitFilter, setLimitFilter] = useState(25);
  const [reviewComments, setReviewComments] = useState<Record<string, string>>(
    {},
  );
  const [reviewResults, setReviewResults] = useState<
    Record<string, ReviewDecisionResponse>
  >({});
  const [reviewLoadingId, setReviewLoadingId] = useState<string | null>(null);
  const [reviewErrors, setReviewErrors] = useState<Record<string, string>>({});
  const [appliedFilters, setAppliedFilters] = useState({
    decision: "",
    agentId: "",
    limit: 25,
  });

  const [events, setEvents] = useState<AuditEventItem[] | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    setErrorStatus(null);
    try {
      const data = await fetchAuditEvents(
        {
          decision: appliedFilters.decision || undefined,
          agentId: appliedFilters.agentId || undefined,
          limit: appliedFilters.limit,
        },
        accessToken || null,
      );
      setEvents(data.items);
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
  }, [accessToken, appliedFilters]);

  useEffect(() => {
    let cancelled = false;
    fetchAuditEvents(
      {
        decision: appliedFilters.decision || undefined,
        agentId: appliedFilters.agentId || undefined,
        limit: appliedFilters.limit,
      },
      accessToken || null,
    )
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
  }, [accessToken, appliedFilters]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <p className="text-xs text-[var(--text-secondary)]">
            Workspace / Audit Logs
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Audit Logs
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Filterable record of gateway decisions, matched policy IDs, and
            masked metadata.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadLogs()}
          disabled={loading}
          className="h-9 rounded border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {/* Single-row filter toolbar with uniform h-9 controls */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setLoading(true);
          setAppliedFilters({
            decision: decisionFilter,
            agentId: agentFilter.trim(),
            limit: limitFilter,
          });
        }}
        className="rounded-md border border-[var(--border)] bg-[var(--bg-card)] p-3 flex flex-wrap items-end gap-3"
      >
        <div className="w-40">
          <label
            htmlFor="filter-decision"
            className="block text-[11px] font-medium text-[var(--text-secondary)]"
          >
            Decision
          </label>
          <select
            id="filter-decision"
            value={decisionFilter}
            onChange={(e) => setDecisionFilter(e.target.value)}
            className="mt-1 w-full h-9 rounded border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
          >
            <option value="">All decisions</option>
            <option value="allow">Allow</option>
            <option value="block">Block</option>
            <option value="review">Review</option>
          </select>
        </div>

        <div className="flex-1 min-w-[160px]">
          <label
            htmlFor="filter-agent"
            className="block text-[11px] font-medium text-[var(--text-secondary)]"
          >
            Agent ID
          </label>
          <input
            id="filter-agent"
            type="text"
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            placeholder="e.g. demo-agent"
            className="mt-1 w-full h-9 rounded border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
          />
        </div>

        <div className="w-24">
          <label
            htmlFor="filter-limit"
            className="block text-[11px] font-medium text-[var(--text-secondary)]"
          >
            Limit
          </label>
          <select
            id="filter-limit"
            value={limitFilter}
            onChange={(e) => setLimitFilter(Number(e.target.value))}
            className="mt-1 w-full h-9 rounded border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-xs tabular-nums text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            className="h-9 rounded bg-[var(--primary-action)] px-4 text-xs font-medium text-[var(--primary-action-text)] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={() => {
              setDecisionFilter("");
              setAgentFilter("");
              setLimitFilter(25);
              setLoading(true);
              setAppliedFilters({ decision: "", agentId: "", limit: 25 });
            }}
            className="h-9 rounded border border-[var(--border)] bg-[var(--bg-card)] px-3.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
          >
            Reset
          </button>
        </div>
      </form>

      {loading && (
        <div
          role="status"
          className="rounded-md border border-[var(--border)] bg-[var(--bg-card)] p-5 text-sm text-[var(--system-accent)]"
        >
          Loading audit logs...
        </div>
      )}

      {!loading && error && errorStatus === 401 && (
        <section className="rounded-md border border-[var(--border)] bg-[var(--bg-card)] p-8 text-center space-y-3">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Authentication required
          </h2>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Configure a Session Bearer token to inspect workspace audit logs.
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
            Audit Log Query Error
          </p>
          <p className="text-[var(--text-secondary)]">{error}</p>
        </div>
      )}

      {!loading && !error && events && events.length === 0 && (
        <div className="rounded-md border border-[var(--border)] bg-[var(--bg-card)] p-6 text-sm text-[var(--text-secondary)]">
          No audit events match the current filters.
        </div>
      )}

      {!loading && !error && events && events.length > 0 && (
        <div className="rounded-md border border-[var(--border)] bg-[var(--bg-card)] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
              <tr>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  Decision
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  Action / Tool
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  Resource
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  Reason
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  Request ID
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  Audit Event ID
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium">
                  Timestamp
                </th>
                <th scope="col" className="px-3 py-2.5 font-medium text-right">
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {events.map((event) => {
                const isExpanded = expandedId === event.id;
                const maskedSummary = maskMetadataSummary(
                  event.metadata_summary,
                  event.data_class,
                );
                return (
                  <Fragment key={event.id}>
                    <tr className="text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors">
                      <td className="px-3 py-3 whitespace-nowrap">
                        <DecisionBadge decision={event.decision} />
                      </td>
                      <td className="px-3 py-3 font-mono">
                        <div className="font-medium">{event.tool_name}</div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {event.action}
                        </div>
                      </td>
                      <td className="px-3 py-3 font-mono text-[var(--text-secondary)]">
                        <div>
                          {event.resource_type}/{event.resource_id}
                        </div>
                        <div className="text-[11px]">{event.agent_id}</div>
                      </td>
                      <td
                        className="px-3 py-3 max-w-[160px] text-[var(--text-secondary)]"
                        title={event.reason}
                      >
                        <span className="block truncate">{event.reason}</span>
                        <span className="sr-only">
                          {" "}
                          — Full reason: {event.reason}
                        </span>
                      </td>
                      <td className="px-3 py-3 font-mono text-[var(--text-secondary)] whitespace-nowrap">
                        {event.request_id}
                      </td>
                      <td className="px-3 py-3 font-mono text-[var(--text-secondary)] whitespace-nowrap">
                        {event.id}
                      </td>
                      <td className="px-3 py-3 font-mono tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                        {formatTimestamp(event.created_at)}
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() =>
                            setExpandedId(isExpanded ? null : event.id)
                          }
                          className="h-7 rounded border border-[var(--border)] bg-[var(--bg-card)] px-2.5 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
                        >
                          {isExpanded ? "Hide" : "Inspect"}
                        </button>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-[var(--bg-canvas)]">
                        <td colSpan={8} className="px-5 py-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                            <div className="space-y-2.5">
                              <p className="text-[var(--text-secondary)] font-semibold">
                                Decision Reason
                              </p>
                              <p className="text-[var(--text-primary)]">
                                {event.reason}
                              </p>
                              <p className="text-[var(--text-secondary)] font-semibold pt-1">
                                Matched Policy IDs
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {event.matched_policy_ids.map((pid) => (
                                  <span
                                    key={pid}
                                    className="rounded border border-[var(--border)] bg-[var(--bg-card)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-primary)]"
                                  >
                                    {pid}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="space-y-2.5">
                              <p className="text-[var(--text-secondary)] font-semibold">
                                Resource &amp; Masked Metadata
                              </p>
                              <p className="font-mono text-[var(--text-secondary)]">
                                {event.resource_type}/{event.resource_id} (
                                {event.data_class}) · risk: {event.risk} ·
                                executed: {String(event.executed)}
                              </p>
                              <pre className="overflow-x-auto rounded border border-[var(--border)] bg-[var(--bg-card)] p-3 font-mono text-[11px] text-[var(--text-primary)]">
                                {JSON.stringify(maskedSummary, null, 2)}
                              </pre>

                              {event.decision === "review" && (
                                <div className="mt-3 rounded border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-2.5">
                                  <p
                                    className="font-semibold"
                                    style={{ color: "var(--decision-review)" }}
                                  >
                                    Human Review Decision (dry-run)
                                  </p>
                                  {reviewResults[event.id] ? (
                                    <p className="text-xs text-[var(--text-primary)]">
                                      Recorded:{" "}
                                      <span className="font-semibold uppercase">
                                        {reviewResults[event.id].decision}
                                      </span>{" "}
                                      · executed: false
                                      {reviewResults[event.id].comment
                                        ? ` · "${reviewResults[event.id].comment}"`
                                        : ""}
                                    </p>
                                  ) : (
                                    <div className="space-y-2">
                                      <input
                                        type="text"
                                        aria-label={`Review comment for ${event.request_id}`}
                                        placeholder="Optional reviewer note (synthetic)"
                                        value={reviewComments[event.id] ?? ""}
                                        onChange={(e) =>
                                          setReviewComments((prev) => ({
                                            ...prev,
                                            [event.id]: e.target.value,
                                          }))
                                        }
                                        className="w-full h-9 rounded border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-xs text-[var(--text-primary)]"
                                      />
                                      <div className="flex flex-wrap gap-2">
                                        {(
                                          [
                                            ["approved", "Approve (dry-run)"],
                                            ["rejected", "Reject"],
                                          ] as [ReviewDecisionOutcome, string][]
                                        ).map(([outcome, label]) => (
                                          <button
                                            key={outcome}
                                            type="button"
                                            disabled={reviewLoadingId === event.id}
                                            onClick={async () => {
                                              setReviewLoadingId(event.id);
                                              setReviewErrors((prev) => {
                                                const next = { ...prev };
                                                delete next[event.id];
                                                return next;
                                              });
                                              try {
                                                const res =
                                                  await submitReviewDecision(
                                                    event.id,
                                                    {
                                                      decision: outcome,
                                                      comment:
                                                        reviewComments[
                                                          event.id
                                                        ] ?? "",
                                                    },
                                                    accessToken,
                                                  );
                                                setReviewResults((prev) => ({
                                                  ...prev,
                                                  [event.id]: res,
                                                }));
                                              } catch (err) {
                                                const msg =
                                                  err instanceof ApiError
                                                    ? err.message
                                                    : "Failed to submit review decision.";
                                                setReviewErrors((prev) => ({
                                                  ...prev,
                                                  [event.id]: msg,
                                                }));
                                              } finally {
                                                setReviewLoadingId(null);
                                              }
                                            }}
                                            className="h-8 rounded border border-[var(--border)] bg-[var(--bg-subtle)] px-3 text-xs font-medium text-[var(--text-primary)] hover:opacity-90 disabled:opacity-50"
                                          >
                                            {label}
                                          </button>
                                        ))}
                                      </div>
                                      {reviewErrors[event.id] && (
                                        <p
                                          className="text-xs"
                                          style={{ color: "var(--decision-block)" }}
                                        >
                                          {reviewErrors[event.id]}
                                        </p>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
