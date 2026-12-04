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
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
          {title}
        </h1>
        <p className="mt-1 text-sm text-slate-400">{description}</p>
      </div>

      <section className="rounded-lg border border-slate-800 bg-slate-900 p-6 space-y-4">
        <div className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300">
          Upcoming milestone — scheduled after Playground integration
        </div>

        <div>
          <h2 className="text-sm font-medium text-slate-200">
            Planned capabilities
          </h2>
          <ul className="mt-2 list-disc list-inside space-y-1 text-sm text-slate-400">
            {plannedItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
