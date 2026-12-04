import { PlaceholderPage } from "@/components/placeholder-page";

export default function OverviewPage() {
  return (
    <PlaceholderPage
      title="Overview"
      description="Workspace governance summary for AI-agent tool calls."
      plannedItems={[
        "Summary cards: total requests, allowed, blocked, review, and policy violations",
        "Recent gateway decisions and quick link to Playground",
        "Workspace and time-window context",
      ]}
    />
  );
}
