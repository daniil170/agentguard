"use client";

import { useState } from "react";
import { DecisionBadge } from "@/components/decision-badge";
import { useSession } from "@/components/session-provider";
import { ApiError, evaluateToolCall } from "@/lib/api-client";
import { PLAYGROUND_SCENARIOS } from "@/lib/scenarios";
import type { Decision, ToolCallResponse } from "@/lib/types";

function decisionDotColor(decision: Decision): string {
  switch (decision) {
    case "allow":
      return "var(--decision-allow)";
    case "block":
      return "var(--decision-block)";
    case "review":
      return "var(--decision-review)";
  }
}

export default function PlaygroundPage() {
  const { accessToken, setAuthPopoverOpen } = useSession();
  const [selectedId, setSelectedId] = useState<string>(
    PLAYGROUND_SCENARIOS[0].id,
  );
  const [loading, setLoading] = useState(false);
  const [payloadOpen, setPayloadOpen] = useState(false);
  const [result, setResult] = useState<ToolCallResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

  const selectedScenario =
    PLAYGROUND_SCENARIOS.find((s) => s.id === selectedId) ??
    PLAYGROUND_SCENARIOS[0];

  async function handleRunSelected() {
    setLoading(true);
    setError(null);
    setErrorStatus(null);

    try {
      const response = await evaluateToolCall(
        selectedScenario.payload,
        accessToken || null,
      );
      setResult(response);
    } catch (err) {
      setResult(null);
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
  }

  return (
    <div className="space-y-6">
      {/* Header + stepper */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <p className="text-xs text-[var(--text-secondary)]">
            Workspace / Playground
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Playground
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Select a synthetic scenario and inspect how the deterministic Policy
            Engine evaluates it.
          </p>
        </div>

        <ol
          aria-label="Evaluation stepper"
          className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]"
        >
          <li className="font-medium text-[var(--text-primary)]">
            1. Tool call
          </li>
          <li aria-hidden="true">→</li>
          <li className="font-medium text-[var(--text-primary)]">
            2. Policy check
          </li>
          <li aria-hidden="true">→</li>
          <li
            className={
              result
                ? "font-semibold text-[var(--system-accent)]"
                : "text-[var(--text-secondary)]"
            }
          >
            3. Decision
          </li>
          <li aria-hidden="true">→</li>
          <li
            className={
              result
                ? "font-semibold text-[var(--text-primary)]"
                : "text-[var(--text-secondary)]"
            }
          >
            4. Audit
          </li>
        </ol>
      </div>

      {/* Split layout: Scenario list on left + Inspector on right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Flat compact scenario list */}
        <section
          aria-label="Controlled tool-call scenarios"
          className="lg:col-span-4 rounded-md border border-[var(--border)] bg-[var(--bg-card)] divide-y divide-[var(--border)]"
        >
          {PLAYGROUND_SCENARIOS.map((scenario) => {
            const isSelected = scenario.id === selectedScenario.id;
            return (
              <button
                key={scenario.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedId(scenario.id);
                  setResult(null);
                  setError(null);
                  setErrorStatus(null);
                }}
                className={`w-full text-left px-4 py-3.5 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--system-accent)] ${
                  isSelected
                    ? "border-l-2 border-[var(--system-accent)] bg-[var(--bg-subtle)]"
                    : "border-l-2 border-transparent hover:bg-[var(--bg-subtle)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-medium text-[var(--text-primary)]">
                    {scenario.title}
                  </h3>
                  <span
                    title={`Expected: ${scenario.expectedDecision}`}
                    aria-label={`Expected decision: ${scenario.expectedDecision}`}
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: decisionDotColor(
                        scenario.expectedDecision,
                      ),
                    }}
                  />
                </div>
                <p className="mt-1 font-mono text-xs text-[var(--text-secondary)]">
                  {scenario.payload.tool_name}
                </p>
              </button>
            );
          })}
        </section>

        {/* Right: Single unified inspector */}
        <section
          aria-label="Scenario inspector"
          className="lg:col-span-8 rounded-md border border-[var(--border)] bg-[var(--bg-card)] p-6 space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                {selectedScenario.title}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {selectedScenario.subtitle}
              </p>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleRunSelected()}
              className="h-9 rounded bg-[var(--primary-action)] px-4 text-xs font-medium text-[var(--primary-action-text)] hover:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--system-accent)]"
            >
              {loading ? "Evaluating..." : "Run scenario"}
            </button>
          </div>

          {/* Decision & explanation */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
              Decision &amp; explanation
            </h3>

            {loading && (
              <p
                className="text-sm text-[var(--system-accent)]"
                role="status"
              >
                Evaluating tool call against deterministic Policy Engine...
              </p>
            )}

            {error && errorStatus === 401 && (
              <div
                role="alert"
                className="rounded border border-[var(--border)] bg-[var(--bg-canvas)] p-4 text-xs space-y-2"
              >
                <p className="font-semibold text-[var(--text-primary)]">
                  Authentication required
                </p>
                <p className="text-[var(--text-secondary)]">{error}</p>
                <button
                  type="button"
                  onClick={() => setAuthPopoverOpen(true)}
                  className="h-8 rounded bg-[var(--primary-action)] px-3 text-xs font-medium text-[var(--primary-action-text)]"
                >
                  Configure Bearer Token
                </button>
              </div>
            )}

            {error && errorStatus !== 401 && (
              <div
                role="alert"
                className="rounded border border-[var(--border)] bg-[var(--bg-canvas)] px-4 py-3 text-xs"
                style={{ color: "var(--decision-block)" }}
              >
                <strong className="font-semibold">Gateway Unavailable:</strong>{" "}
                {error}
              </div>
            )}

            {!loading && !error && !result && (
              <div className="rounded border border-dashed border-[var(--border)] bg-[var(--bg-canvas)] p-5 text-xs text-[var(--text-secondary)]">
                Click <strong className="text-[var(--text-primary)]">Run scenario</strong>{" "}
                to evaluate this tool call through the Gateway API.
              </div>
            )}

            {result && (
              <div className="rounded-md border border-[var(--border)] bg-[var(--bg-canvas)] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="text-2xl font-semibold tracking-tight uppercase"
                      style={{ color: decisionDotColor(result.decision) }}
                    >
                      {result.decision}
                    </span>
                    <DecisionBadge decision={result.decision} />
                  </div>
                  <span className="font-mono text-xs text-[var(--text-secondary)]">
                    Executed: {String(result.executed)}
                  </span>
                </div>

                <div>
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    Why this was{" "}
                    {result.decision === "allow"
                      ? "allowed"
                      : result.decision === "block"
                        ? "blocked"
                        : "sent for review"}
                  </p>
                  <p className="mt-1 text-sm text-[var(--text-primary)]">
                    {result.reason}
                  </p>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--border)] text-xs">
                  <div>
                    <dt className="text-[var(--text-secondary)]">Risk</dt>
                    <dd className="mt-0.5 font-mono font-medium uppercase text-[var(--text-primary)]">
                      {result.risk}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-secondary)]">Request ID</dt>
                    <dd className="mt-0.5 font-mono text-[var(--text-primary)] break-all">
                      {result.request_id}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-secondary)]">
                      Audit Event ID
                    </dt>
                    <dd className="mt-0.5 font-mono text-[var(--text-primary)] break-all">
                      {result.audit_event_id}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>

          {/* Policy evaluation */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
              Policy evaluation
            </h3>
            {result ? (
              <div className="flex flex-wrap gap-2">
                {result.matched_policy_ids.map((policyId) => (
                  <span
                    key={policyId}
                    className="rounded border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)]"
                  >
                    {policyId}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-secondary)]">
                Matched policy IDs will appear here after evaluation.
              </p>
            )}
          </div>

          {/* Collapsible Input payload */}
          <div className="space-y-2 border-t border-[var(--border)] pt-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
                Input payload
              </h3>
              <button
                type="button"
                aria-expanded={payloadOpen}
                onClick={() => setPayloadOpen((prev) => !prev)}
                className="h-7 rounded border border-[var(--border)] bg-[var(--bg-canvas)] px-2.5 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--system-accent)]"
              >
                {payloadOpen ? "Hide payload" : "Show payload"}
              </button>
            </div>
            {payloadOpen && (
              <pre className="max-h-64 overflow-y-auto overflow-x-auto rounded border border-[var(--border)] bg-[var(--bg-canvas)] p-4 font-mono text-xs text-[var(--text-primary)]">
                {JSON.stringify(selectedScenario.payload, null, 2)}
              </pre>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
