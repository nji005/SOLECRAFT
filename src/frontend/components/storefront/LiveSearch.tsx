"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Search, X } from "lucide-react";
import type { SearchSuggestionItem } from "@/shared/types/product";
import { formatIDR } from "@/shared/utils/format-currency";
import { cn } from "@/frontend/lib/utils";
import { SneakerImage } from "./SneakerImage";

interface LiveSearchProps {
  className?: string;
  onNavigate?: () => void;
  autoFocus?: boolean;
}

export function LiveSearch({
  className,
  onNavigate,
  autoFocus = false,
}: LiveSearchProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<SearchSuggestionItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isOpen, setIsOpen] = React.useState(false);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  React.useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  React.useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}&limit=6`,
          { signal: controller.signal }
        );
        if (!response.ok) return;
        const data = (await response.json()) as {
          items?: SearchSuggestionItem[];
        };
        setResults(Array.isArray(data.items) ? data.items : []);
        setIsOpen(true);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setResults([]);
        }
      } finally {
        setIsLoading(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setIsOpen(false);
    onNavigate?.();
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  function handleSelect() {
    setIsOpen(false);
    setQuery("");
    onNavigate?.();
  }

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3 h-4 w-4 stroke-[1.5] text-muted-foreground"
          aria-hidden="true"
        />
        <label htmlFor="navbar-sku-search" className="sr-only">
          Search by sneaker name or SKU
        </label>
        <input
          ref={inputRef}
          id="navbar-sku-search"
          type="search"
          value={query}
          onFocus={() => {
            if (query.trim().length >= 2) setIsOpen(true);
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.trim().length >= 2) {
              setIsOpen(true);
            } else {
              setIsOpen(false);
            }
          }}
          placeholder="Search name or SKU..."
          className="h-10 w-full rounded-[4px] border border-border bg-background-alt pr-8 pl-9 text-[12px] text-foreground placeholder:text-muted-foreground transition-colors duration-150 focus:border-primary focus:bg-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
        />
        {isLoading ? (
          <Loader2
            className="absolute right-2.5 h-3.5 w-3.5 animate-spin text-muted-foreground"
            aria-hidden="true"
          />
        ) : query.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setResults([]);
              setIsOpen(false);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2 rounded-full p-0.5 text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
          </button>
        ) : null}
      </form>

      {/* Live Search Dropdown Results */}
      {isOpen && query.trim().length >= 2 && (
        <div
          role="listbox"
          aria-label="Sneaker search suggestions"
          className="absolute top-full right-0 z-50 mt-2 w-full min-w-[320px] max-w-[400px] overflow-hidden rounded-[6px] border border-border bg-background shadow-[0_8px_24px_rgba(31,29,26,0.08)]"
        >
          {isLoading && results.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs text-muted-foreground">
              Searching sneakers &amp; style codes...
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-6 text-center">
              <p className="text-xs font-medium text-foreground">
                No pairs found for &ldquo;{query.trim()}&rdquo;
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Try a brand (Jordan, Samba) or style code (CZ0790-102).
              </p>
            </div>
          ) : (
            <>
              <div className="max-h-[340px] divide-y divide-border overflow-y-auto">
                {results.map((item) => (
                  <Link
                    key={item.id}
                    href={`/products/${item.slug}`}
                    onClick={handleSelect}
                    className="flex items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-background-alt"
                  >
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[6px] border border-border bg-surface">
                      <SneakerImage
                        src={item.primaryImageUrl}
                        alt={item.name}
                        brandName={item.brandName}
                        sku={item.sku}
                        colorway={item.colorway}
                        sizes="48px"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-foreground">
                        {item.name}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-text-muted">
                        <span className="tabular-nums">{item.sku}</span>
                        <span aria-hidden="true">•</span>
                        <span className="font-semibold text-foreground tabular-nums">
                          {formatIDR(item.minPrice)}
                        </span>
                      </div>
                    </div>
                    {item.hasReadyStock && (
                      <span className="shrink-0 rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-medium text-badge-ready-fg">
                        Ready
                      </span>
                    )}
                  </Link>
                ))}
              </div>
              <Link
                href={`/search?q=${encodeURIComponent(query.trim())}`}
                onClick={() => {
                  setIsOpen(false);
                  onNavigate?.();
                }}
                className="flex items-center justify-between border-t border-border bg-background-alt px-4 py-2.5 text-xs font-semibold text-primary transition-colors hover:text-primary-hover"
              >
                <span>View all results for &ldquo;{query.trim()}&rdquo;</span>
                <ArrowRight className="h-3.5 w-3.5 stroke-[1.5]" aria-hidden="true" />
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
