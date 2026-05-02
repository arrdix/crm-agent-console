import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="h-full overflow-hidden bg-[var(--app-bg)] px-4 py-4 2xl:px-6">
      <div className="grid h-full min-h-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="min-h-0 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="mt-3 h-3 w-56 max-w-full" />
            </div>
            <Skeleton className="h-8 w-24 shrink-0" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="rounded-md border border-[var(--border)] p-3">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="mt-4 h-7 w-16" />
                <Skeleton className="mt-3 h-2 w-full" />
              </div>
            ))}
          </div>

          <div className="mt-5 grid min-h-0 gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(260px,0.8fr)]">
            <div className="rounded-md border border-[var(--border)] p-3">
              <Skeleton className="h-4 w-32" />
              <div className="mt-5 space-y-3">
                {Array.from({ length: 7 }).map((_, index) => (
                  <Skeleton key={index} className="h-9 w-full" />
                ))}
              </div>
            </div>
            <div className="rounded-md border border-[var(--border)] p-3">
              <Skeleton className="h-4 w-28" />
              <div className="mt-5 space-y-3">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Skeleton key={index} className="h-12 w-full" />
                ))}
              </div>
            </div>
          </div>
        </section>

        <aside className="hidden min-h-0 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 lg:block">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-5 h-24 w-full" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
