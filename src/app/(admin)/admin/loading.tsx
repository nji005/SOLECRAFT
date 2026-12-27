export default function AdminLoading() {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 p-6 lg:p-8">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 w-56 animate-pulse rounded-[6px] bg-[#EFECE6]" />
          <div className="h-4 w-72 animate-pulse rounded-[4px] bg-[#EFECE6]" />
        </div>
        <div className="h-10 w-36 animate-pulse rounded-[4px] bg-[#EFECE6]" />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="space-y-3 rounded-[8px] border border-border bg-background p-5"
          >
            <div className="h-3 w-28 animate-pulse rounded-[4px] bg-[#EFECE6]" />
            <div className="h-7 w-36 animate-pulse rounded-[6px] bg-[#EFECE6]" />
            <div className="h-3 w-24 animate-pulse rounded-[4px] bg-[#EFECE6]" />
          </div>
        ))}
      </div>

      <div className="h-80 w-full animate-pulse rounded-[8px] border border-border bg-[#EFECE6]" />
    </div>
  );
}
