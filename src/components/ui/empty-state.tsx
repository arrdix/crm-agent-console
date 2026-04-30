import { FileSearch } from "lucide-react";

type EmptyStateProps = {
  title: string;
  description: string;
};

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-6 text-center">
      <div className="mb-4 flex size-14 items-center justify-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)]">
        <FileSearch className="size-6 text-[var(--accent)]" strokeWidth={1.5} />
      </div>
      <h3 className="text-sm font-semibold text-[var(--text)]">{title}</h3>
      <p className="mt-1 max-w-64 text-xs leading-5 text-[var(--text-muted)]">{description}</p>
    </div>
  );
}
