import type { Decision } from "@/lib/types";

interface DecisionBadgeProps {
  decision: Decision;
}

const DECISION_CONFIG: Record<
  Decision,
  { label: string; symbol: string; classes: string }
> = {
  allow: {
    label: "ALLOW",
    symbol: "✓",
    classes:
      "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  },
  block: {
    label: "BLOCK",
    symbol: "✕",
    classes: "border-rose-500/40 bg-rose-500/10 text-rose-300",
  },
  review: {
    label: "REVIEW",
    symbol: "!",
    classes: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  },
};

export function DecisionBadge({ decision }: DecisionBadgeProps) {
  const cfg = DECISION_CONFIG[decision];
  return (
    <span
      role="status"
      aria-label={`Decision: ${cfg.label}`}
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold tracking-wide ${cfg.classes}`}
    >
      <span aria-hidden="true" className="font-mono font-bold">
        [{cfg.symbol}]
      </span>
      <span>{cfg.label}</span>
    </span>
  );
}
