import { PlaceholderPage } from "@/components/placeholder-page";

export default function AuditLogsPage() {
  return (
    <PlaceholderPage
      title="Audit Logs"
      description="Traceable record of every gateway decision, matched policy IDs, and actor metadata."
      plannedItems={[
        "Searchable and filterable audit log table",
        "Decision explanation drawer with matched policy IDs",
      ]}
    />
  );
}
