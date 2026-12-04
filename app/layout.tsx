import type { Metadata } from "next";
import { Geist_Mono, Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DocAgent × OceanMind | Assistant documentaire & suivi littoral",
  description:
    "DocAgent (architecture multi-agents IA) transforme vos observations terrain en données structurées pour Surfrider Foundation Europe.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${spaceGrotesk.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-dvh flex-col bg-[#0B1020] text-[#E6E9F5]">
        <Navbar />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8"
        >
          {children}
        </main>
        <footer className="border-t border-slate-800/80 bg-[#0B1020]/90 py-5 text-center text-xs text-[#A6B1D0]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <span className="font-semibold text-[#E6E9F5]">DocAgent</span> ×{" "}
            <span className="font-semibold text-[#22D3EE]">OceanMind</span> —
            Prototype citoyen pour{" "}
            <span className="font-semibold text-[#E6E9F5]">
              Surfrider Foundation Europe
            </span>{" "}
            · Équipe{" "}
            <span className="font-semibold text-[#E6E9F5]">
              couldn&apos;t find a name!
            </span>{" "}
            (Nuit de l&apos;Info 2026)
          </div>
        </footer>
      </body>
    </html>
  );
}
