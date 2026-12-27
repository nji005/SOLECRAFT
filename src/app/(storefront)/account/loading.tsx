import { Skeleton } from "@/frontend/components/ui/skeleton";

export default function AccountLoading() {
  return (
    <div className="flex w-full flex-col gap-6">
      {/* Top Section Header Card */}
      <div className="rounded-[8px] border border-border bg-background p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-3 w-28 bg-surface" />
            <Skeleton className="h-7 w-52 bg-surface" />
          </div>
          <Skeleton className="h-9 w-36 rounded-[4px] bg-surface" />
        </div>

        {/* Filter Pills Row */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton
              key={i}
              className="h-8 w-24 rounded-full bg-background-alt"
            />
          ))}
        </div>
      </div>

      {/* Stacked Content / Order Cards */}
      <div className="flex flex-col gap-4">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-[8px] border border-border bg-background p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div className="flex items-center gap-3">
                <Skeleton className="h-4 w-36 bg-surface" />
                <Skeleton className="h-5 w-20 rounded-full bg-background-alt" />
              </div>
              <Skeleton className="h-4 w-28 bg-surface" />
            </div>

            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <Skeleton className="h-16 w-16 shrink-0 rounded-[8px] bg-surface" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-48 bg-surface" />
                  <Skeleton className="h-3.5 w-32 bg-background-alt" />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Skeleton className="h-5 w-28 bg-surface" />
                <Skeleton className="h-9 w-28 rounded-[4px] bg-surface" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
