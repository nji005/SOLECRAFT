import Link from "next/link";

export default function ProductNotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-[1520px] flex-col items-center justify-center px-6 py-20 text-center lg:px-10 xl:px-12">
      <p className="text-[12px] font-semibold tracking-[0.14em] text-text-muted uppercase">
        404 — PAIR NOT FOUND
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold text-foreground sm:text-4xl">
        Sneaker Not Available
      </h1>
      <p className="mt-3 max-w-md text-[15px] text-muted-foreground">
        This sneaker may have moved out of rotation or the link is outdated.
        Explore our full legit-checked catalog instead.
      </p>
      <Link
        href="/products"
        className="mt-8 inline-flex h-11 items-center justify-center rounded-[4px] bg-primary px-6 text-[12px] font-semibold tracking-[0.12em] text-primary-foreground uppercase transition-colors hover:bg-primary-hover"
      >
        Browse All Sneakers
      </Link>
    </div>
  );
}
