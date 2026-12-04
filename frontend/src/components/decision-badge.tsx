import type { Decision } from "@/lib/types";

const DECISION_META: Record<
  Decision,
  { label: string; symbol: string; colorVar: string }
> = {
  allow: {
    label: "Allow",
    symbol: "✓",
    colorVar: "var(--decision-allow)",
  },
  block: {
    label: "Block",
    symbol: "✕",
    colorVar: "var(--decision-block)",
  },
  review: {
    label: "Review",
    symbol: "!",
    colorVar: "var(--decision-review)",
  },
};

export function DecisionBadge({ decision }: { decision: Decision }) {
  const meta = DECISION_META[decision];
  return (
    <span
      aria-label={`Decision: ${meta.label}`}
      style={{ color: meta.colorVar, borderColor: "var(--border)" }}
      className="inline-flex items-center gap-1.5 rounded border bg-[var(--bg-card)] px-2 py-0.5 text-xs font-medium"
    >
      <span aria-hidden="true" className="font-semibold">
        {meta.symbol}
      </span>
      <span>{meta.label}</span>
    </span>
  );
}
