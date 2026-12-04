interface PlaceholderPageProps {
  title: string;
  description: string;
  plannedItems: readonly string[];
}

export function PlaceholderPage({
  title,
  description,
  plannedItems,
}: PlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E7EB] pb-4">
        <p className="text-xs text-[#6B7280]">Workspace / {title}</p>
        <h1 className="mt-0.5 text-2xl font-semibold tracking-tight text-[#111827]">
          {title}
        </h1>
        <p className="mt-1 text-sm text-[#4B5563]">{description}</p>
      </div>

      <section className="rounded-md border border-[#E5E7EB] bg-white p-6 space-y-4">
        <div className="inline-flex items-center rounded border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-1 text-xs font-medium text-[#374151]">
          Upcoming P1 milestone
        </div>

        <div>
          <h2 className="text-sm font-medium text-[#111827]">
            Planned capabilities
          </h2>
          <ul className="mt-2 list-disc list-inside space-y-1 text-sm text-[#4B5563]">
            {plannedItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
