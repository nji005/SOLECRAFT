export default function CatalogLoading() {
  return (
    <div className="w-full bg-background">
      <div className="w-full border-b border-border bg-background-alt">
        <div className="mx-auto w-full max-w-[1520px] px-6 py-10 lg:px-10 xl:px-12">
          <div className="h-3 w-28 animate-pulse rounded-[4px] bg-[#EFECE6]" />
          <div className="mt-3 h-9 w-64 animate-pulse rounded-[6px] bg-[#EFECE6]" />
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-[1520px] grid-cols-1 gap-8 px-6 py-10 lg:grid-cols-12 lg:px-10 xl:px-12">
        {/* Sidebar Skeleton */}
        <div className="hidden flex-col gap-5 lg:col-span-3 lg:flex">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="space-y-3 border-b border-border pb-5"
            >
              <div className="h-4 w-28 animate-pulse rounded-[4px] bg-[#EFECE6]" />
              <div className="h-3.5 w-full animate-pulse rounded-[4px] bg-[#EFECE6]" />
              <div className="h-3.5 w-4/5 animate-pulse rounded-[4px] bg-[#EFECE6]" />
              <div className="h-3.5 w-3/5 animate-pulse rounded-[4px] bg-[#EFECE6]" />
            </div>
          ))}
        </div>

        {/* 3-Column Product Grid Skeleton */}
        <div className="lg:col-span-9">
          <div className="mb-6 flex items-center justify-between">
            <div className="h-4 w-36 animate-pulse rounded-[4px] bg-[#EFECE6]" />
            <div className="h-10 w-44 animate-pulse rounded-[4px] bg-[#EFECE6]" />
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="flex flex-col gap-3 rounded-[8px] border border-border bg-background p-4"
              >
                <div className="aspect-square w-full animate-pulse rounded-[8px] bg-[#EFECE6]" />
                <div className="h-3 w-20 animate-pulse rounded-[4px] bg-[#EFECE6]" />
                <div className="h-5 w-4/5 animate-pulse rounded-[4px] bg-[#EFECE6]" />
                <div className="h-5 w-1/2 animate-pulse rounded-[4px] bg-[#EFECE6]" />
                <div className="mt-2 h-10 w-full animate-pulse rounded-[4px] bg-[#EFECE6]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
