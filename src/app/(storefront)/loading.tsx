export default function StorefrontLoading() {
  return (
    <div className="w-full bg-background">
      {/* Hero Skeleton */}
      <div className="w-full border-b border-border bg-background-alt">
        <div className="mx-auto grid w-full max-w-[1520px] grid-cols-1 gap-8 px-6 py-16 lg:grid-cols-12 lg:px-10 lg:py-24 xl:px-12">
          <div className="flex flex-col gap-5 lg:col-span-6">
            <div className="h-3.5 w-48 animate-pulse rounded-[4px] bg-[#EFECE6]" />
            <div className="h-12 w-4/5 animate-pulse rounded-[6px] bg-[#EFECE6]" />
            <div className="h-12 w-3/5 animate-pulse rounded-[6px] bg-[#EFECE6]" />
            <div className="h-16 w-full max-w-md animate-pulse rounded-[6px] bg-[#EFECE6]" />
            <div className="h-12 w-40 animate-pulse rounded-[4px] bg-[#EFECE6]" />
          </div>
          <div className="hidden lg:col-span-6 lg:block">
            <div className="h-[380px] w-full animate-pulse rounded-[8px] bg-[#EFECE6]" />
          </div>
        </div>
      </div>

      {/* Product Grid Skeleton */}
      <div className="mx-auto w-full max-w-[1520px] px-6 py-16 lg:px-10 xl:px-12">
        <div className="mb-8 flex items-end justify-between">
          <div className="space-y-2">
            <div className="h-3 w-32 animate-pulse rounded-[4px] bg-[#EFECE6]" />
            <div className="h-8 w-64 animate-pulse rounded-[6px] bg-[#EFECE6]" />
          </div>
          <div className="h-5 w-20 animate-pulse rounded-[4px] bg-[#EFECE6]" />
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col gap-3 rounded-[8px] border border-border bg-background p-4"
            >
              <div className="aspect-square w-full animate-pulse rounded-[8px] bg-[#EFECE6]" />
              <div className="h-3 w-20 animate-pulse rounded-[4px] bg-[#EFECE6]" />
              <div className="h-5 w-3/4 animate-pulse rounded-[4px] bg-[#EFECE6]" />
              <div className="h-5 w-1/2 animate-pulse rounded-[4px] bg-[#EFECE6]" />
              <div className="mt-2 h-10 w-full animate-pulse rounded-[4px] bg-[#EFECE6]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
