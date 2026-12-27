export default function ProductDetailLoading() {
  return (
    <div className="w-full bg-background">
      <div className="w-full border-b border-border bg-background">
        <div className="mx-auto w-full max-w-[1520px] px-6 py-4 lg:px-10 xl:px-12">
          <div className="h-3.5 w-56 animate-pulse rounded-[4px] bg-[#EFECE6]" />
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-[1520px] grid-cols-1 gap-10 px-6 py-12 lg:grid-cols-12 lg:gap-12 lg:px-10 xl:px-12">
        {/* Gallery Skeleton */}
        <div className="space-y-4 lg:col-span-7">
          <div className="aspect-[4/3] w-full animate-pulse rounded-[8px] bg-[#EFECE6]" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="aspect-square animate-pulse rounded-[6px] bg-[#EFECE6]"
              />
            ))}
          </div>
        </div>

        {/* Purchase Panel Skeleton */}
        <div className="space-y-5 lg:col-span-5">
          <div className="h-3.5 w-28 animate-pulse rounded-[4px] bg-[#EFECE6]" />
          <div className="h-9 w-4/5 animate-pulse rounded-[6px] bg-[#EFECE6]" />
          <div className="h-4 w-48 animate-pulse rounded-[4px] bg-[#EFECE6]" />
          <div className="h-10 w-52 animate-pulse rounded-[6px] bg-[#EFECE6]" />

          <div className="grid grid-cols-3 gap-2.5 pt-4 sm:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-[4px] bg-[#EFECE6]"
              />
            ))}
          </div>

          <div className="h-12 w-full animate-pulse rounded-[4px] bg-[#EFECE6]" />
          <div className="h-12 w-full animate-pulse rounded-[4px] bg-[#EFECE6]" />
        </div>
      </div>
    </div>
  );
}
