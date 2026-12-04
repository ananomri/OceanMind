"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const NAV_ITEMS = [
  { href: "/", label: "Accueil" },
  { href: "/session/new", label: "DocAgent Studio" },
  { href: "/history", label: "Historique" },
  { href: "/dashboard", label: "Dashboard Surfrider" },
];

export function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#0B1020]/85 text-[#E6E9F5] backdrop-blur-md">
      <a
        href="#main-content"
        className="visually-hidden fixed left-3 top-3 z-50 rounded-lg bg-[#7C5CFF] px-4 py-2 text-sm font-semibold text-white shadow-lg"
      >
        Aller au contenu principal
      </a>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-3 rounded-xl py-1 pr-2 transition-opacity hover:opacity-95"
        >
          <span
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C5CFF] to-[#22D3EE] text-[#060B16] shadow-md shadow-[#7C5CFF]/25"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5 fill-none stroke-current"
              strokeWidth="2.2"
            >
              <path
                d="M12 3l2.2 4.8L19 10l-4.8 2.2L12 17l-2.2-4.8L5 10l4.8-2.2L12 3z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M5 19h14" strokeLinecap="round" />
            </svg>
          </span>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-display block text-lg font-bold tracking-tight text-[#E6E9F5]">
                DocAgent
              </span>
              <span className="rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#22D3EE]">
                OceanMind
              </span>
            </div>
            <span className="hidden text-xs text-[#A6B1D0] sm:block">
              Assistant documentaire multi-agents · Surfrider Europe
            </span>
          </div>
        </Link>

        <nav aria-label="Navigation principale" className="hidden md:block">
          <ul className="flex items-center gap-1.5">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-11 items-center rounded-xl px-4 py-2 text-sm font-medium transition-colors duration-200 ${
                      active
                        ? "bg-gradient-to-r from-[#7C5CFF] to-[#22D3EE] font-semibold text-[#060B16] shadow-sm shadow-[#7C5CFF]/30"
                        : "text-[#A6B1D0] hover:bg-[#141B2F] hover:text-[#E6E9F5]"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-700/80 bg-[#141B2F] px-3.5 text-sm font-medium text-[#E6E9F5] transition-colors hover:border-[#22D3EE]/50 md:hidden"
        >
          {menuOpen ? "Fermer" : "Menu"}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Navigation mobile"
          className="border-t border-slate-800/80 bg-[#141B2F]/95 px-4 py-3 backdrop-blur-md md:hidden"
        >
          <ul className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                    className={`flex min-h-12 items-center rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? "bg-gradient-to-r from-[#7C5CFF] to-[#22D3EE] font-semibold text-[#060B16]"
                        : "text-[#A6B1D0] hover:bg-[#1A233D] hover:text-[#E6E9F5]"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
