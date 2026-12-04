"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AudioControls } from "@/components/AudioControls";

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
    <header className="sticky top-0 z-40 border-b border-cyan-500/20 bg-[#051322]/80 text-[#E6F2FA] backdrop-blur-md">
      <a
        href="#main-content"
        className="visually-hidden fixed left-3 top-3 z-50 rounded-lg bg-[#22D3EE] px-4 py-2 text-sm font-semibold text-[#031524] shadow-lg"
      >
        Aller au contenu principal
      </a>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-3 rounded-xl py-1 pr-2 transition-opacity hover:opacity-95"
        >
          <span
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#2DD4BF] to-[#0EA5E9] text-[#031524] shadow-md shadow-cyan-500/25"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6 fill-none stroke-current"
              strokeWidth="2.1"
            >
              <path
                d="M2 14c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 3.5-1.5 5 0"
                strokeLinecap="round"
              />
              <path
                d="M2 18c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 3.5-1.5 5 0"
                strokeLinecap="round"
              />
              <path
                d="M6 10c1.5-3.5 4.5-5 8-5 2.5 0 4.5 1 5.5 2.5-2-.5-3.5 0-4.5 1.5-1 1.5-3 2-5 1.5"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-display block text-lg font-bold tracking-tight text-[#E6F2FA]">
                OceanMind
              </span>
              <span className="rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#22D3EE]">
                DocAgent
              </span>
            </div>
            <span className="hidden text-xs text-[#A5C4DD] sm:block">
              Chaque session compte pour la qualité de l&apos;eau.
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <nav aria-label="Navigation principale" className="hidden lg:block">
            <ul className="flex items-center gap-1.5">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`inline-flex min-h-11 items-center rounded-xl px-3.5 py-2 text-sm font-medium transition-colors duration-200 ${
                        active
                          ? "bg-gradient-to-r from-[#2DD4BF] to-[#22D3EE] font-semibold text-[#031524] shadow-sm shadow-cyan-500/25"
                          : "text-[#A5C4DD] hover:bg-[#0A1F36] hover:text-[#E6F2FA]"
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <AudioControls />

          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-[#0A1F36] px-3 text-sm font-medium text-[#E6F2FA] transition-colors hover:border-[#22D3EE]/60 lg:hidden"
          >
            {menuOpen ? "Fermer" : "Menu"}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Navigation mobile"
          className="border-t border-cyan-500/20 bg-[#071A2E]/95 px-4 py-3 backdrop-blur-md lg:hidden"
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
                        ? "bg-gradient-to-r from-[#2DD4BF] to-[#22D3EE] font-semibold text-[#031524]"
                        : "text-[#A5C4DD] hover:bg-[#0F2C4A] hover:text-[#E6F2FA]"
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
