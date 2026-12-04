"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SessionDetailDialog } from "@/components/sessions/SessionDetailDialog";
import {
  computeDurationMinutes,
  formatDuration,
  PRODUCT_LABELS,
  ProductKey,
  StoredSession,
} from "@/lib/session-utils";

export default function HistoryPage() {
  const [sessions, setSessions] = useState<StoredSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState<StoredSession | null>(null);

  const [reloadTick, setReloadTick] = useState(0);

  function loadHistory() {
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
          throw new Error(data.error || "Impossible de charger l'historique.");
        }
        if (!cancelled) {
          setSessions(data.sessions ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Erreur de chargement de l'historique."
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
  const totalMinutes = sessions.reduce(
    (sum, s) => sum + (computeDurationMinutes(s.start_time, s.end_time) ?? 0),
    0
  );
  const totalHours = (totalMinutes / 60).toFixed(1);
  const uniqueSpots = new Set(
    sessions.map((s) => (s.spot ?? "").trim().toLowerCase()).filter(Boolean)
  ).size;

  return (
    <div className="space-y-6">
      <header className="ai-surface ai-halo relative flex flex-wrap items-center justify-between gap-4 overflow-hidden p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-gradient-to-br from-[#7C5CFF]/25 to-[#22D3EE]/20 blur-3xl"
        />
        <div className="relative">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#E6E9F5] sm:text-3xl">
            Mon historique de sessions
          </h1>
          <p className="mt-1.5 text-sm text-[#A6B1D0]">
            Retrouve toutes les sessions enregistrées et clique sur une fiche pour afficher tous ses détails.
          </p>
        </div>
        <Link
          href="/session/new"
          className="ai-gradient-btn relative inline-flex min-h-12 items-center rounded-xl px-5 py-2.5 text-sm font-bold shadow-sm"
        >
          + Nouvelle session
        </Link>
      </header>

      <section aria-label="Statistiques personnelles" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="ai-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
            Heures totales à l&apos;eau
          </p>
          <p className="font-display mt-2 text-3xl font-bold text-[#22D3EE]">
            {loading ? "..." : `${totalHours} h`}
          </p>
        </div>
        <div className="ai-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
            Nombre de sessions
          </p>
          <p className="font-display mt-2 text-3xl font-bold text-[#E6E9F5]">
            {loading ? "..." : totalSessions}
          </p>
        </div>
        <div className="ai-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
            Spots visités
          </p>
          <p className="font-display mt-2 text-3xl font-bold text-[#C4B5FD]">
            {loading ? "..." : uniqueSpots}
          </p>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-400/45 bg-rose-500/15 p-4 text-sm text-rose-200"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={loadHistory}
            className="min-h-10 rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-600"
          >
            Réessayer
          </button>
        </div>
      )}

      {loading ? (
        <div className="ai-surface p-8 text-center text-sm text-[#A6B1D0]">
          Chargement des sessions...
        </div>
      ) : sessions.length === 0 ? (
        <div className="ai-surface p-8 text-center">
          <p className="text-sm text-[#A6B1D0]">
            Aucune session enregistrée pour l&apos;instant.
          </p>
          <Link
            href="/session/new"
            className="ai-gradient-btn mt-4 inline-flex min-h-11 items-center rounded-xl px-5 py-2 text-sm font-bold"
          >
            Enregistrer ma première session
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {sessions.map((session) => {
            const mins = computeDurationMinutes(session.start_time, session.end_time);
            const duration = formatDuration(mins);
            const totalBoats =
              (session.boats_fishing ?? 0) +
              (session.boats_leisure ?? 0) +
              (session.boats_sail ?? 0);

            return (
              <li key={session.id}>
                <button
                  type="button"
                  onClick={() => setSelectedSession(session)}
                  className="ai-card w-full cursor-pointer p-5 text-left transition-all duration-200 hover:border-[#22D3EE]/55 hover:bg-[#1A233D]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-bold text-[#E6E9F5]">
                          {session.spot || "Spot non précisé"}
                        </h2>
                        {session.city && (
                          <span className="text-xs text-[#A6B1D0]">({session.city})</span>
                        )}
                        {session.waterman_name && (
                          <span className="rounded-full border border-[#7C5CFF]/35 bg-[#7C5CFF]/15 px-2.5 py-0.5 text-xs font-medium text-[#C4B5FD]">
                            {session.waterman_name}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-[#A6B1D0]">
                        {session.date || "Date inconnue"} ·{" "}
                        {session.start_time && session.end_time
                          ? `${session.start_time} – ${session.end_time}`
                          : "Horaires non précisés"}{" "}
                        · <strong className="text-[#22D3EE]">{duration}</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {session.visible_pollution.length > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-200">
                          <span aria-hidden="true">⚠</span>
                          <span>
                            {session.visible_pollution.length} pollution
                            {session.visible_pollution.length > 1 ? "s" : ""}
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-200">
                          <span aria-hidden="true">✓</span>
                          <span>Eau sans pollution visible</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-[#A6B1D0]">
                    <span>Baigneurs : {session.swimmers ?? 0}</span>
                    <span>Nautiques : {session.nautical_users ?? 0}</span>
                    <span>Bateaux : {totalBoats}</span>
                    {session.products.length > 0 && (
                      <span>
                        Produits :{" "}
                        {session.products
                          .map((p) => PRODUCT_LABELS[p as ProductKey] ?? p)
                          .join(", ")}
                      </span>
                    )}
                  </div>

                  {session.visible_pollution.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {session.visible_pollution.map((item) => (
                        <span
                          key={item}
                          className="rounded-full border border-rose-400/30 bg-rose-500/15 px-2.5 py-0.5 text-xs font-medium text-rose-200"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  )}

                  {session.notes && (
                    <p className="mt-3 rounded-xl border border-slate-800 bg-[#0B1020]/70 p-3 text-sm text-[#E6E9F5]">
                      {session.notes}
                    </p>
                  )}

                  <p className="mt-3 text-xs font-semibold text-[#22D3EE]">
                    Voir tous les détails →
                  </p>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <SessionDetailDialog
        session={selectedSession}
        onClose={() => setSelectedSession(null)}
      />
    </div>
  );
}
