import { DecisionBadge } from "@/components/decision-badge";
import type { Decision } from "@/lib/types";

interface BuiltInPolicyRow {
  id: string;
  rule: string;
  scope: string;
  action: string;
  decision: Decision;
  priority: number;
  status: string;
}

const BUILTIN_POLICIES: readonly BuiltInPolicyRow[] = [
  {
    id: "policy-block-protected-delete",
    rule: "documents.delete (tag: protected)",
    scope: "documents:write",
    action: "delete",
    decision: "block",
    priority: 100,
    status: "Active",
  },
  {
    id: "policy-block-confidential-external",
    rule: "external.webhook (confidential / restricted)",
    scope: "external:export",
    action: "export",
    decision: "block",
    priority: 95,
    status: "Active",
  },
  {
    id: "policy-review-financial-transfer",
    rule: "finance.transfer (amount >= 0.01)",
    scope: "finance:transfer",
    action: "transfer",
    decision: "review",
    priority: 80,
    status: "Active",
  },
  {
    id: "policy-allow-internal-read",
    rule: "documents.read (public / internal)",
    scope: "documents:read",
    action: "read",
    decision: "allow",
    priority: 50,
    status: "Active",
  },
  {
    id: "system-default-fail-closed",
    rule: "unknown.* fail-closed",
    scope: "unmatched / out-of-scope",
    action: "*",
    decision: "block",
    priority: 0,
    status: "Enforced",
  },
];

export default function PoliciesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <p className="text-xs text-[var(--text-secondary)]">
            Workspace / Policies
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Policies
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Deterministic workspace rules evaluated before any AI-agent tool
            call.
          </p>
        </div>

        <span className="rounded border border-[var(--border)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]">
          Built-in · Read-only in MVP
        </span>
      </div>

      <div className="rounded-md border border-[var(--border)] bg-[var(--bg-card)] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">
                Rule / Scope
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Action
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Decision
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Priority
              </th>
              <th scope="col" className="px-5 py-3 font-medium">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {BUILTIN_POLICIES.map((policy) => (
              <tr
                key={policy.id}
                className="hover:bg-[var(--bg-subtle)] transition-colors"
              >
                <td className="px-5 py-4">
                  <p className="font-mono text-xs font-medium text-[var(--text-primary)]">
                    {policy.rule}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                    {policy.id} · scope: {policy.scope}
                  </p>
                </td>
                <td className="px-5 py-4 font-mono text-[var(--text-primary)]">
                  {policy.action}
                </td>
                <td className="px-5 py-4">
                  <DecisionBadge decision={policy.decision} />
                </td>
                <td className="px-5 py-4 font-mono tabular-nums text-[var(--text-primary)]">
                  {policy.priority}
                </td>
                <td className="px-5 py-4 text-[var(--text-secondary)]">
                  {policy.status}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
