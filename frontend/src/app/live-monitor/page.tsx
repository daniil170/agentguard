import { PlaceholderPage } from "@/components/placeholder-page";

export default function LiveMonitorPage() {
  return (
    <PlaceholderPage
      title="Live Monitor"
      description="Real-time view of incoming tool-call evaluations and pending human reviews."
      plannedItems={[
        "Live stream of allow, block, and review decisions",
        "Human review queue with safe approve/reject workflow",
      ]}
    />
  );
}
