import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getServerSession } from "@/server/auth";

export default async function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getServerSession();
  if (session?.user) {
    redirect("/");
  }
  return (
    <div className="grid min-h-screen grid-cols-1 bg-background lg:grid-cols-2">
      {/* Left Half (50%): Editorial Travertine Sneaker Showcase */}
      <aside
        aria-label="SoleCraft Editorial Showcase"
        className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-surface p-10 lg:flex xl:p-12"
      >
        <Image
          src="/images/stitch/auth-editorial.webp"
          alt="Neutral-toned sneakers styled on a travertine plinth in soft morning window light"
          fill
          priority
          sizes="50vw"
          className="object-cover"
        />

        {/* Top-Left Wordmark + Back to Store Card */}
        <div className="relative z-10 flex items-start justify-between">
          <div className="inline-flex flex-col gap-1 rounded-[4px] border border-border bg-background-alt/95 px-4 py-3">
            <Link
              href="/"
              className="flex flex-col items-start rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <span className="font-display text-lg font-bold tracking-[0.14em] leading-none text-foreground">
                SOLECRAFT
              </span>
              <span className="mt-1 text-[10px] font-medium tracking-[0.2em] leading-none text-muted-foreground uppercase">
                FOOTWEAR
              </span>
            </Link>
            <Link
              href="/"
              className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
              <span>Back to Store</span>
            </Link>
          </div>
        </div>

        {/* Bottom-Left Editorial Caption Block */}
        <div className="relative z-10 max-w-md rounded-[4px] border border-border bg-background-alt/95 px-6 py-4">
          <p className="font-editorial text-xl text-primary">
            Curated Authenticity, Every Step
          </p>
          <p className="mt-1 text-sm leading-relaxed text-foreground">
            100% legit-checked multi-brand sneakers delivered across Indonesia.
          </p>
        </div>
      </aside>

      {/* Right Half (50%): Crisp White Authentication Panel */}
      <main className="flex min-h-screen flex-col justify-between bg-background px-6 py-8 sm:px-10 lg:justify-center lg:p-12">
        {/* Mobile-only Header */}
        <div className="flex items-center justify-between lg:hidden">
          <Link href="/" className="flex flex-col items-start">
            <span className="font-display text-base font-bold tracking-[0.14em] leading-none text-foreground">
              SOLECRAFT
            </span>
            <span className="mt-1 text-[9px] font-medium tracking-[0.2em] leading-none text-muted-foreground uppercase">
              FOOTWEAR
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
            <span>Back to Store</span>
          </Link>
        </div>

        <div className="mx-auto my-auto w-full max-w-[400px] py-10 lg:py-0">
          {children}
        </div>

        <div className="text-center text-xs text-text-muted lg:hidden">
          &copy; {new Date().getFullYear()} SoleCraft Footwear.
        </div>
      </main>
    </div>
  );
}
