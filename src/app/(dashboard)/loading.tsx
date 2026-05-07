import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  const navItems = Array.from({ length: 5 });
  const primaryCards = Array.from({ length: 3 });
  const listRows = Array.from({ length: 6 });

  return (
    <div className="h-full overflow-auto bg-[var(--app-bg)] px-4 py-4 lg:px-5 2xl:px-7">
      <section className="min-h-full rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <div className="border-b border-[var(--border)] px-5 py-5">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <Skeleton className="h-2.5 w-28 rounded-[3px]" />
              <Skeleton className="mt-3 h-7 w-72 max-w-full rounded-[4px]" />
              <Skeleton className="mt-3 h-3 w-full max-w-[32rem] rounded-[3px]" />
            </div>
            <div className="flex flex-wrap gap-2">
              {navItems.map((_, index) => (
                <Skeleton key={index} className="h-8 w-20 rounded-[999px]" />
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-5 px-5 py-5">
          <div className="grid gap-3 md:grid-cols-3">
            {primaryCards.map((_, index) => (
              <div key={index} className="rounded-md border border-[var(--border)] p-4">
                <Skeleton className="h-3 w-20 rounded-[3px]" />
                <Skeleton className="mt-4 h-6 w-16 rounded-[4px]" />
                <Skeleton className="mt-3 h-3 w-full rounded-[3px]" />
                <Skeleton className="mt-2 h-3 w-4/5 rounded-[3px]" />
              </div>
            ))}
          </div>

          <div className="rounded-md border border-[var(--border)]">
            <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] px-4 py-3">
              <Skeleton className="h-3 w-28 rounded-[3px]" />
              <Skeleton className="h-8 w-24 rounded-[4px]" />
            </div>
            <div className="divide-y divide-[var(--border)]">
              {listRows.map((_, index) => (
                <div
                  key={index}
                  className="grid gap-3 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_7rem] sm:items-center"
                >
                  <div className="min-w-0">
                    <Skeleton className="h-3 w-full max-w-[26rem] rounded-[3px]" />
                    <Skeleton className="mt-2 h-2.5 w-2/3 max-w-[16rem] rounded-[3px]" />
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <Skeleton className="h-3 w-14 rounded-[3px]" />
                    <Skeleton className="h-8 w-8 rounded-[6px]" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
