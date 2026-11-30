import Link from "next/link";
import { NavLinks } from "./nav-links";

export function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="font-heading text-lg font-bold tracking-tight whitespace-nowrap">
          Already Reacted<span className="text-accent-fg">?</span>
        </Link>
        <NavLinks />
      </div>
    </header>
  );
}
