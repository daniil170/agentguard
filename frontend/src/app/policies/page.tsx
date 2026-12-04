import { PlaceholderPage } from "@/components/placeholder-page";

export default function PoliciesPage() {
  return (
    <PlaceholderPage
      title="Policies"
      description="Deterministic workspace rules governing agent actions, resources, scope, and risk."
      plannedItems={[
        "Policy list with decision, priority, enabled state, and scope",
        "Enum-based policy editor (no arbitrary code execution)",
      ]}
    />
  );
}
