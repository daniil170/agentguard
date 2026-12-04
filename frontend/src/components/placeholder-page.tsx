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
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          {description}
        </p>
      </div>

      <section className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-4">
        <div className="inline-flex items-center rounded-md bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
          Bootstrap placeholder — no business logic or API integration yet
        </div>

        <div>
          <h2 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            Planned for upcoming P0/P1 milestones
          </h2>
          <ul className="mt-2 list-disc list-inside space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
            {plannedItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
