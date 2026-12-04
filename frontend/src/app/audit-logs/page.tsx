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
  const { accessToken, authBoundary } = useSession();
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

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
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
      } else {
        setError("Unable to reach AgentGuard Gateway.");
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
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setEvents(null);
          if (err instanceof ApiError) {
            setError(err.detail);
          } else {
            setError("Unable to reach AgentGuard Gateway.");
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
            Audit Logs
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Filterable record of gateway decisions, matched policy IDs, and
            masked metadata.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadLogs()}
          disabled={loading}
          className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          {loading ? "Loading..." : "Refresh"}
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
        className="rounded-lg border border-slate-800 bg-slate-900 p-4 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
      >
        <div>
          <label
            htmlFor="filter-decision"
            className="block text-xs font-medium text-slate-300"
          >
            Decision
          </label>
          <select
            id="filter-decision"
            value={decisionFilter}
            onChange={(e) => setDecisionFilter(e.target.value)}
            className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <option value="">All decisions</option>
            <option value="allow">Allow</option>
            <option value="block">Block</option>
            <option value="review">Review</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-agent"
            className="block text-xs font-medium text-slate-300"
          >
            Agent ID
          </label>
          <input
            id="filter-agent"
            type="text"
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            placeholder="e.g. demo-agent"
            className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-600 focus-visible:outline-2 focus-visible:outline-cyan-400"
          />
        </div>

        <div>
          <label
            htmlFor="filter-limit"
            className="block text-xs font-medium text-slate-300"
          >
            Limit
          </label>
          <select
            id="filter-limit"
            value={limitFilter}
            onChange={(e) => setLimitFilter(Number(e.target.value))}
            className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus-visible:outline-2 focus-visible:outline-cyan-400"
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
            className="flex-1 rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            Apply Filters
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
            className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            Reset
          </button>
        </div>
      </form>

      {loading && (
        <div
          role="status"
          className="rounded-lg border border-slate-800 bg-slate-900 p-6 text-sm text-cyan-300"
        >
          Loading audit logs...
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-5 text-sm text-rose-200 space-y-1"
        >
          <p className="font-semibold">Audit Log Query Error</p>
          <p className="text-xs">{error}</p>
        </div>
      )}

      {!loading && !error && events && events.length === 0 && (
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
          No audit events match the current filters.
        </div>
      )}

      {!loading && !error && events && events.length > 0 && (
        <div className="rounded-lg border border-slate-800 bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-900/90 text-slate-400">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Decision
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Tool / Action
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Agent / Workspace
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Risk
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Request ID
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Audit Event ID
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Timestamp
                </th>
                <th scope="col" className="px-4 py-3 font-medium text-right">
                  Details
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {events.map((event) => {
                const isExpanded = expandedId === event.id;
                const maskedSummary = maskMetadataSummary(
                  event.metadata_summary,
                  event.data_class,
                );
                return (
                  <Fragment key={event.id}>
                    <tr className="text-slate-200 hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <DecisionBadge decision={event.decision} />
                      </td>
                      <td className="px-4 py-3 font-mono">
                        <div>{event.tool_name}</div>
                        <div className="text-[11px] text-slate-400">
                          {event.action}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono">
                        <div>{event.agent_id}</div>
                        <div className="text-[11px] text-slate-400">
                          {event.workspace_id}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono uppercase">
                        {event.risk}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {event.request_id}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-300">
                        {event.id}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-400 whitespace-nowrap">
                        {formatTimestamp(event.created_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() =>
                            setExpandedId(isExpanded ? null : event.id)
                          }
                          className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-cyan-400"
                        >
                          {isExpanded ? "Hide" : "Inspect"}
                        </button>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-slate-950/80">
                        <td colSpan={8} className="px-4 py-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                            <div className="space-y-2">
                              <p className="text-slate-400 font-semibold">
                                Decision Reason
                              </p>
                              <p className="text-slate-100">{event.reason}</p>
                              <p className="text-slate-400 font-semibold pt-1">
                                Matched Policy IDs
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {event.matched_policy_ids.map((pid) => (
                                  <span
                                    key={pid}
                                    className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[11px] text-cyan-200"
                                  >
                                    {pid}
                                  </span>
                                ))}
                              </div>
                            </div>
                            <div className="space-y-2">
                              <p className="text-slate-400 font-semibold">
                                Resource &amp; Masked Metadata
                              </p>
                              <p className="font-mono text-slate-300">
                                {event.resource_type} / {event.resource_id} (
                                {event.data_class}) • executed:{" "}
                                {String(event.executed)}
                              </p>
                              <pre className="overflow-x-auto rounded border border-slate-800 bg-slate-900 p-2.5 font-mono text-[11px] text-slate-300">
                                {JSON.stringify(maskedSummary, null, 2)}
                              </pre>

                              {event.decision === "review" && (
                                <div className="mt-3 rounded border border-amber-500/30 bg-amber-500/5 p-3 space-y-2">
                                  <p className="text-amber-300 font-semibold">
                                    Human Review Decision (dry-run)
                                  </p>
                                  {reviewResults[event.id] ? (
                                    <p className="text-xs text-slate-200">
                                      Recorded:{" "}
                                      <span className="font-semibold uppercase">
                                        {reviewResults[event.id].decision}
                                      </span>{" "}
                                      • executed: false
                                      {reviewResults[event.id].comment
                                        ? ` • "${reviewResults[event.id].comment}"`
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
                                        className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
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
                                            className={
                                              outcome === "approved"
                                                ? "rounded bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                                                : "rounded bg-rose-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-rose-400 disabled:opacity-50"
                                            }
                                          >
                                            {label}
                                          </button>
                                        ))}
                                      </div>
                                      {reviewErrors[event.id] && (
                                        <p className="text-xs text-rose-300">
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
