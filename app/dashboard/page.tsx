"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import { computeDurationMinutes, StoredSession } from "@/lib/session-utils";
import { playBubbleChime } from "@/lib/sound-fx";

const SpotsMap = dynamic(() => import("@/components/dashboard/SpotsMap"), {
  ssr: false,
  loading: () => (
    <div className="ai-surface flex h-[360px] items-center justify-center text-sm text-[#A6B1D0] sm:h-[420px]">
      Chargement de la carte des spots...
    </div>
  ),
});

export default function DashboardPage() {
  const [sessions, setSessions] = useState<StoredSession[]>([]);
  const [source, setSource] = useState<"supabase" | "memory" | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reloadTick, setReloadTick] = useState(0);

  function loadSessions() {
    setLoading(true);
    setError(null);
    setReloadTick((t) => t + 1);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/sessions", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Impossible de charger le dashboard.");
        }
        if (!cancelled) {
          setSessions(data.sessions ?? []);
          setSource(data.source ?? null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Erreur de chargement des données."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const totalSessions = sessions.length;
  const totalMinutes = sessions.reduce((acc, s) => {
    return acc + (computeDurationMinutes(s.start_time, s.end_time) ?? 0);
  }, 0);
  const totalHours = (totalMinutes / 60).toFixed(1);
  const sessionsWithPollution = sessions.filter(
    (s) => s.visible_pollution.length > 0
  ).length;
  const pollutionPercent =
    totalSessions > 0
      ? Math.round((sessionsWithPollution / totalSessions) * 100)
      : 0;

  function handleExportAllCsv() {
    playBubbleChime();
    const a = document.createElement("a");
    a.href = "/api/sessions/export";
    a.download = `oceanmind-surfrider-sessions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  return (
    <div className="space-y-6">
      <header className="ai-surface ai-halo relative flex flex-wrap items-center justify-between gap-4 overflow-hidden p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-gradient-to-br from-[#7C5CFF]/25 to-[#22D3EE]/20 blur-3xl"
        />
        <div className="relative">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#E6E9F5] sm:text-3xl">
            Dashboard Surfrider Foundation Europe
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#A6B1D0]">
            Données citoyennes collectées toute l&apos;année pour soutenir le suivi permanent de la qualité des eaux côtières en Europe.
          </p>
          {source && (
            <p className="mt-2 inline-block rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-3 py-0.5 text-xs font-medium text-[#67E8F9]">
              Source : {source === "supabase" ? "Base Supabase en direct" : "Jeu de démonstration local"}
            </p>
          )}
        </div>
        <button
          type="button"
          disabled={loading || sessions.length === 0}
          onClick={handleExportAllCsv}
          className="ai-gradient-btn relative inline-flex min-h-12 items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold shadow-sm disabled:opacity-50"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2.2" aria-hidden="true">
            <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Exporter CSV</span>
        </button>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-400/45 bg-rose-500/15 p-4 text-sm text-rose-200"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={loadSessions}
            className="min-h-10 rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-600"
          >
            Réessayer
          </button>
        </div>
      )}

      <section aria-label="Indicateurs clés" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="ai-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
            Sessions enregistrées
          </p>
          <p className="font-display mt-2 text-3xl font-bold text-[#E6E9F5]">
            {loading ? "..." : totalSessions}
          </p>
          <p className="mt-1 text-xs text-[#A6B1D0]">Observations citoyennes validées</p>
        </div>
        <div className="ai-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
            Heures cumulées à l&apos;eau
          </p>
          <p className="font-display mt-2 text-3xl font-bold text-[#22D3EE]">
            {loading ? "..." : `${totalHours} h`}
          </p>
          <p className="mt-1 text-xs text-[#A6B1D0]">Exposition réelle des usagers</p>
        </div>
        <div className="ai-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
            Sessions avec pollution visible
          </p>
          <p className="font-display mt-2 text-3xl font-bold text-rose-400">
            {loading ? "..." : `${pollutionPercent} %`}
          </p>
          <p className="mt-1 text-xs text-[#A6B1D0]">
            {sessionsWithPollution} session{sessionsWithPollution > 1 ? "s" : ""} concernée
            {sessionsWithPollution > 1 ? "s" : ""}
          </p>
        </div>
      </section>

      {loading ? (
        <div className="ai-surface p-8 text-center text-sm text-[#A6B1D0]">
          Chargement des statistiques et de la carte...
        </div>
      ) : sessions.length === 0 ? (
        <div className="ai-surface p-8 text-center text-sm text-[#A6B1D0]">
          Aucune session enregistrée pour le moment.
        </div>
      ) : (
        <>
          <section aria-labelledby="map-heading" className="space-y-3">
            <h2 id="map-heading" className="font-display text-lg font-bold text-[#E6E9F5]">
              Carte des spots suivis
            </h2>
            <SpotsMap sessions={sessions} />
          </section>

          <DashboardCharts sessions={sessions} />
        </>
      )}
    </div>
  );
}
