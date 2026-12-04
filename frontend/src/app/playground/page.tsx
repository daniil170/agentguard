import { PlaceholderPage } from "@/components/placeholder-page";

export default function PlaygroundPage() {
  return (
    <PlaceholderPage
      title="Playground"
      description="Interactive synthetic environment to test tool-call scenarios without real side effects."
      plannedItems={[
        "Five built-in demo scenarios (allow, block, review, leak, unknown tool)",
        "Structured request builder and live gateway decision preview",
      ]}
    />
  );
}
