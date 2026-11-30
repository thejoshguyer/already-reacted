import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";
import { REQUEST_URL } from "@/lib/links";

export function RequestButton({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <a
      href={REQUEST_URL}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex h-11 items-center gap-1.5 rounded-lg bg-cta px-4 text-sm font-semibold whitespace-nowrap text-cta-fg transition-opacity duration-150 hover:opacity-90 ${className}`}
    >
      {children}
      <ArrowUpRightIcon size={16} weight="bold" aria-hidden />
      <span className="sr-only">(opens Buy Me a Coffee)</span>
    </a>
  );
}

export function RequestLink({ children }: { children: ReactNode }) {
  return (
    <a
      href={REQUEST_URL}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 font-semibold text-accent-fg underline decoration-accent-fg/30 underline-offset-4 transition-colors duration-150 hover:decoration-accent-fg"
    >
      {children}
      <ArrowUpRightIcon size={14} weight="bold" aria-hidden />
      <span className="sr-only">(opens Buy Me a Coffee)</span>
    </a>
  );
}
