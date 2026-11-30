import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import type { ReactNode } from "react";
import type { CatalogParams } from "@/lib/catalog-params";
import { catalogHref } from "@/lib/catalog-url";

const itemClass = "flex h-11 items-center gap-1.5 rounded-lg border border-border px-4 text-sm font-medium";

function PageLink({ href, children }: { href: string | null; children: ReactNode }) {
  if (!href) {
    return (
      <span aria-disabled="true" className={`${itemClass} opacity-40`}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} className={`${itemClass} bg-surface transition-colors duration-150 hover:border-muted-fg/50`}>
      {children}
    </Link>
  );
}

export function Pagination({ params, pageCount }: { params: CatalogParams; pageCount: number }) {
  if (pageCount <= 1) return null;
  const { page } = params;

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4">
      <PageLink href={page > 1 ? catalogHref(params, { page: page - 1 }) : null}>
        <CaretLeftIcon size={16} aria-hidden />
        Previous
      </PageLink>
      <p className="text-sm text-muted-fg tabular-nums">
        Page {Math.min(page, pageCount)} of {pageCount}
      </p>
      <PageLink href={page < pageCount ? catalogHref(params, { page: page + 1 }) : null}>
        Next
        <CaretRightIcon size={16} aria-hidden />
      </PageLink>
    </nav>
  );
}
