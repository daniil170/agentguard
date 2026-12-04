"use client";

import { useState } from "react";
import { DecisionBadge } from "@/components/decision-badge";
import { useSession } from "@/components/session-provider";
import { ApiError, evaluateToolCall } from "@/lib/api-client";
import { PLAYGROUND_SCENARIOS, type PlaygroundScenario } from "@/lib/scenarios";
import type { ToolCallResponse } from "@/lib/types";

export default function PlaygroundPage() {
  const { accessToken, authBoundary } = useSession();
  const [selectedId, setSelectedId] = useState<string>(PLAYGROUND_SCENARIOS[0].id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ToolCallResponse | null>(null);

  const selectedScenario: PlaygroundScenario =
    PLAYGROUND_SCENARIOS.find((s) => s.id === selectedId) ??
    PLAYGROUND_SCENARIOS[0];

  async function handleRunScenario(scenario: PlaygroundScenario) {
    setSelectedId(scenario.id);
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await evaluateToolCall(
        scenario.payload,
        accessToken || null,
      );
      setResult(response);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError("Unexpected error while calling AgentGuard Gateway.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
            Playground
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Send synthetic tool-call requests to{" "}
            <code className="font-mono text-cyan-300">
              POST /api/v1/tool-calls
            </code>{" "}
            and inspect deterministic Policy Engine decisions.
          </p>
        </div>
      </div>

      {!authBoundary.configured && !accessToken && (
        <div
          role="note"
          className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200"
        >
          <p className="font-semibold">Authentication Boundary</p>
          <p className="mt-1 text-xs text-amber-200/90">
            {authBoundary.message}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          aria-label="Synthetic scenarios"
          className="lg:col-span-5 space-y-3"
        >
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            5 Synthetic Scenarios
          </h2>
          <div className="space-y-2.5">
            {PLAYGROUND_SCENARIOS.map((scenario) => {
              const isSelected = scenario.id === selectedScenario.id;
              return (
                <div
                  key={scenario.id}
                  className={`rounded-lg border p-4 transition-colors ${
                    isSelected
                      ? "border-cyan-500/60 bg-slate-900"
                      : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-100">
                        {scenario.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        {scenario.subtitle}
                      </p>
                    </div>
                    <DecisionBadge decision={scenario.expectedDecision} />
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <code className="text-[11px] font-mono text-slate-400">
                      {scenario.payload.tool_name} ({scenario.payload.action})
                    </code>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void handleRunScenario(scenario)}
                      className="rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
                    >
                      {loading && isSelected ? "Evaluating..." : "Run scenario"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section
          aria-label="Gateway request and decision"
          className="lg:col-span-7 space-y-4"
        >
          <div className="rounded-lg border border-slate-800 bg-slate-900 p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-200">
                  Gateway Decision Output
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Input → Policy Evaluation → Decision
                </p>
              </div>
              {result && <DecisionBadge decision={result.decision} />}
            </div>

            {loading && (
              <p className="text-sm text-cyan-300" role="status">
                Evaluating tool call against deterministic Policy Engine...
              </p>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-md border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-200"
              >
                <p className="font-semibold">Gateway Error</p>
                <p className="mt-1 text-xs">{error}</p>
              </div>
            )}

            {!loading && !error && !result && (
              <p className="text-sm text-slate-400">
                Select and run a scenario on the left to inspect the live
                Gateway decision.
              </p>
            )}

            {result && (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                <div className="rounded border border-cyan-500/30 bg-[#0B0F17] p-3.5 sm:col-span-2">
                  <dt className="text-slate-400 font-medium">
                    Why this was{" "}
                    {result.decision === "allow"
                      ? "allowed"
                      : result.decision === "block"
                        ? "blocked"
                        : "sent for review"}
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-slate-100">
                    {result.reason}
                  </dd>
                </div>

                <div className="rounded border border-slate-800 bg-slate-950 p-3">
                  <dt className="text-slate-400 font-medium">Risk Level</dt>
                  <dd className="mt-1 font-mono uppercase text-slate-100">
                    {result.risk}
                  </dd>
                </div>

                <div className="rounded border border-slate-800 bg-slate-950 p-3">
                  <dt className="text-slate-400 font-medium">Executed</dt>
                  <dd className="mt-1 font-mono text-emerald-300">
                    {String(result.executed)} (no real execution)
                  </dd>
                </div>

                <div className="rounded border border-slate-800 bg-slate-950 p-3">
                  <dt className="text-slate-400 font-medium">Request ID</dt>
                  <dd className="mt-1 font-mono text-slate-200 break-all">
                    {result.request_id}
                  </dd>
                </div>

                <div className="rounded border border-slate-800 bg-slate-950 p-3">
                  <dt className="text-slate-400 font-medium">Audit Event ID</dt>
                  <dd className="mt-1 font-mono text-slate-200 break-all">
                    {result.audit_event_id}
                  </dd>
                </div>

                <div className="rounded border border-slate-800 bg-slate-950 p-3 sm:col-span-2">
                  <dt className="text-slate-400 font-medium">
                    Matched Policies
                  </dt>
                  <dd className="mt-1.5 flex flex-wrap gap-1.5">
                    {result.matched_policy_ids.map((policyId) => (
                      <span
                        key={policyId}
                        className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-cyan-200"
                      >
                        {policyId}
                      </span>
                    ))}
                  </dd>
                </div>
              </dl>
            )}
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-900 p-5 space-y-2">
            <h2 className="text-sm font-semibold text-slate-200">
              Request Payload ({selectedScenario.title})
            </h2>
            <pre className="overflow-x-auto rounded border border-slate-800 bg-slate-950 p-3 text-xs font-mono text-slate-300">
              {JSON.stringify(selectedScenario.payload, null, 2)}
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}
