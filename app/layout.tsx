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
  title: "OceanMind × DocAgent | Suivi citoyen des océans & qualité de l'eau",
  description:
    "Chaque session compte pour la qualité de l'eau. Assistant documentaire multi-agents et suivi littoral pour Surfrider Foundation Europe.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${spaceGrotesk.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="relative flex min-h-dvh flex-col bg-[#051322] text-[#E6F2FA]">
        {/* Atmospheric twilight Atlantic ocean background photo + contrast scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div
            className="h-full w-full bg-cover bg-center bg-no-repeat opacity-55"
            style={{ backgroundImage: "url('/images/ocean-bg.jpg')" }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(5, 19, 34, 0.68) 0%, rgba(5, 19, 34, 0.56) 45%, rgba(4, 14, 26, 0.88) 100%)",
            }}
          />
        </div>

        <Navbar />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8"
        >
          {children}
        </main>
        <footer className="border-t border-cyan-500/20 bg-[#051322]/85 py-5 text-center text-xs text-[#A5C4DD] backdrop-blur-md">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <span className="font-semibold text-[#22D3EE]">OceanMind</span> ×{" "}
            <span className="font-semibold text-[#E6F2FA]">DocAgent</span> —
            Prototype citoyen pour{" "}
            <span className="font-semibold text-[#E6F2FA]">
              Surfrider Foundation Europe
            </span>{" "}
            · Équipe{" "}
            <span className="font-semibold text-[#E6F2FA]">
              couldn&apos;t find a name!
            </span>{" "}
            (Nuit de l&apos;Info 2026)
          </div>
        </footer>
      </body>
    </html>
  );
}
