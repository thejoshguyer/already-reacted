import Link from "next/link";
import { NavLinks } from "./nav-links";
import { RequestButton } from "./request-link";

export function SiteHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="font-heading text-lg font-bold tracking-tight whitespace-nowrap">
          Already Reacted<span className="text-accent-fg">?</span>
        </Link>
        <div className="flex items-center gap-2">
          <NavLinks />
          <RequestButton className="ml-2 hidden sm:inline-flex">Request a song</RequestButton>
        </div>
      </div>
    </header>
  );
}
