"use client";

import { ListBulletsIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Search", Icon: MagnifyingGlassIcon },
  { href: "/catalog", label: "Catalog", Icon: ListBulletsIcon },
] as const;

export function NavLinks() {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary">
      <ul className="flex items-center gap-1">
        {LINKS.map(({ href, label, Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-11 items-center gap-2 rounded-lg px-2 text-sm font-medium min-[400px]:px-2.5 sm:px-3 transition-colors duration-150 ${
                  active ? "bg-subtle text-fg" : "text-muted-fg hover:bg-subtle hover:text-fg"
                }`}
              >
                <Icon size={18} className="hidden min-[400px]:block" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
