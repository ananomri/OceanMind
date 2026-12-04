"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  computeDurationMinutes,
  formatDuration,
  PRODUCT_LABELS,
  ProductKey,
  StoredSession,
} from "@/lib/session-utils";
import { playBubbleChime } from "@/lib/sound-fx";

interface SessionDetailDialogProps {
  session: StoredSession | null;
  onClose: () => void;
}

function formatCreatedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatCount(value: number | null | undefined): string {
  return value === null || value === undefined ? "Non renseigné" : String(value);
}

export function SessionDetailDialog({ session, onClose }: SessionDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [expandedJsonId, setExpandedJsonId] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (session) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [session]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    // Fallback light-dismiss when closedby="any" is unsupported (e.g. Safari)
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  if (!session) {
    return (
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        {...({ closedby: "any" } as Record<string, string>)}
        onClose={onClose}
        className="m-auto w-[min(94vw,46rem)] rounded-3xl border border-slate-700/80 bg-[#141B2F] p-0 text-[#E6E9F5] shadow-2xl"
      />
    );
  }

  const showJson = expandedJsonId === session.id;
  const mins = computeDurationMinutes(session.start_time, session.end_time);
  const duration = formatDuration(mins);
  const totalBoats =
    (session.boats_fishing ?? 0) +
    (session.boats_leisure ?? 0) +
    (session.boats_sail ?? 0);

  const fileSlug = `${session.date || "session"}-${(session.spot || "spot")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, "-")}`;
  const csvExportHref = `/api/sessions/export?id=${encodeURIComponent(session.id)}`;
  const mdExportHref = `/api/sessions/export?id=${encodeURIComponent(session.id)}&format=md`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, string>)}
      onClose={onClose}
      className="m-auto max-h-[88dvh] w-[min(94vw,46rem)] overflow-y-auto rounded-3xl border border-slate-700/80 bg-[#141B2F] p-0 text-[#E6E9F5] shadow-2xl"
    >
      <div className="sticky top-0 z-10 flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 bg-[#0B1020]/95 px-5 py-4 text-[#E6E9F5] backdrop-blur-md sm:px-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 id={titleId} className="font-display text-xl font-bold tracking-tight sm:text-2xl">
              {session.spot || "Spot non précisé"}
            </h1>
            {session.city && (
              <span className="rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-2.5 py-0.5 text-xs font-medium text-[#67E8F9]">
                {session.city}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[#A6B1D0] sm:text-sm">
            Observateur :{" "}
            <strong className="font-semibold text-[#E6E9F5]">
              {session.waterman_name || "Anonyme"}
            </strong>{" "}
            · Enregistrée le {formatCreatedAt(session.created_at)}
          </p>
        </div>

        <form method="dialog">
          <button
            type="submit"
            aria-label="Fermer la fiche détaillée"
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-xl border border-slate-700 bg-[#141B2F] px-3 text-sm font-semibold text-[#E6E9F5] hover:border-[#22D3EE]/50 hover:bg-[#1A233D]"
          >
            Fermer ✕
          </button>
        </form>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {session.visible_pollution.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-200">
              <span aria-hidden="true">⚠</span>
              <span>
                {session.visible_pollution.length} pollution
                {session.visible_pollution.length > 1 ? "s" : ""} signalée
                {session.visible_pollution.length > 1 ? "s" : ""}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-200">
              <span aria-hidden="true">✓</span>
              <span>Eau sans pollution visible</span>
            </span>
          )}

          <div className="flex flex-wrap gap-2">
            <a
              href={mdExportHref}
              download={`oceanmind-${fileSlug}.md`}
              onClick={() => playBubbleChime()}
              className="inline-flex min-h-10 items-center rounded-xl border border-slate-700 bg-[#0B1020] px-3.5 py-1.5 text-xs font-semibold text-[#E6E9F5] hover:border-[#22D3EE]/60 hover:bg-[#0F2C4A]"
            >
              Exporter Markdown
            </a>
            <a
              href={csvExportHref}
              download={`oceanmind-${fileSlug}.csv`}
              onClick={() => playBubbleChime()}
              className="ai-gradient-btn inline-flex min-h-10 items-center rounded-xl px-3.5 py-1.5 text-xs font-bold"
            >
              Exporter CSV
            </a>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-[#0B1020]/70 p-3.5">
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
              Date &amp; Horaires
            </dt>
            <dd className="mt-1 font-semibold text-[#E6E9F5]">
              {session.date || "Date inconnue"} ·{" "}
              {session.start_time && session.end_time
                ? `${session.start_time} – ${session.end_time}`
                : "Horaires non précisés"}
            </dd>
            <dd className="mt-0.5 text-xs font-medium text-[#22D3EE]">
              Durée : {duration}
            </dd>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0B1020]/70 p-3.5">
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
              Localisation &amp; GPS
            </dt>
            <dd className="mt-1 font-semibold text-[#E6E9F5]">
              {session.spot || "Spot non précisé"}
              {session.city ? ` (${session.city})` : ""}
            </dd>
            <dd className="mt-0.5 font-mono text-xs text-[#A6B1D0]">
              {session.lat !== null && session.lng !== null
                ? `Lat ${session.lat.toFixed(4)}, Lng ${session.lng.toFixed(4)}`
                : "Coordonnées GPS non disponibles"}
            </dd>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0B1020]/70 p-3.5">
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
              Fréquentation à l&apos;eau
            </dt>
            <dd className="mt-1 space-y-0.5 text-[#E6E9F5]">
              <p>
                Baigneurs : <strong>{formatCount(session.swimmers)}</strong>
              </p>
              <p>
                Pratiquants nautiques :{" "}
                <strong>{formatCount(session.nautical_users)}</strong>
              </p>
            </dd>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0B1020]/70 p-3.5">
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
              Trafic nautique ({totalBoats} bateau{totalBoats > 1 ? "x" : ""})
            </dt>
            <dd className="mt-1 space-y-0.5 text-[#E6E9F5]">
              <p>
                Pêche : <strong>{formatCount(session.boats_fishing)}</strong> ·
                Plaisance : <strong>{formatCount(session.boats_leisure)}</strong>
              </p>
              <p>
                Voiliers : <strong>{formatCount(session.boats_sail)}</strong>
              </p>
            </dd>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0B1020]/70 p-3.5 sm:col-span-2">
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
              Produits utilisés
            </dt>
            <dd className="mt-1.5 flex flex-wrap gap-1.5">
              {session.products.length > 0 ? (
                session.products.map((p) => (
                  <span
                    key={p}
                    className="rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-3 py-0.5 text-xs font-medium text-[#67E8F9]"
                  >
                    {PRODUCT_LABELS[p as ProductKey] ?? p}
                  </span>
                ))
              ) : (
                <span className="text-[#A6B1D0]">Aucun produit déclaré</span>
              )}
            </dd>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0B1020]/70 p-3.5 sm:col-span-2">
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
              Pollutions visibles observées
            </dt>
            <dd className="mt-1.5 flex flex-wrap gap-1.5">
              {session.visible_pollution.length > 0 ? (
                session.visible_pollution.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-rose-400/35 bg-rose-500/15 px-3 py-0.5 text-xs font-medium text-rose-200"
                  >
                    {item}
                  </span>
                ))
              ) : (
                <span className="text-[#A6B1D0]">Aucune pollution visible</span>
              )}
            </dd>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0B1020]/70 p-3.5 sm:col-span-2">
            <dt className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
              Notes &amp; observations complémentaires
            </dt>
            <dd className="mt-1 whitespace-pre-wrap text-[#E6E9F5]">
              {session.notes || "Aucune note complémentaire."}
            </dd>
          </div>
        </dl>

        <div className="border-t border-slate-800 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs text-[#A6B1D0]">
              ID : {session.id}
            </span>
            <button
              type="button"
              aria-expanded={showJson}
              onClick={() =>
                setExpandedJsonId((curr) => (curr === session.id ? null : session.id))
              }
              className="text-xs font-semibold text-[#22D3EE] underline-offset-4 hover:underline"
            >
              {showJson ? "Masquer le JSON complet" : "Afficher le JSON complet"}
            </button>
          </div>
          {showJson && (
            <pre className="mt-2.5 overflow-x-auto rounded-2xl border border-slate-800 bg-[#070B16] p-3.5 font-mono text-xs text-[#67E8F9]">
              {JSON.stringify(session, null, 2)}
            </pre>
          )}
        </div>
      </div>
    </dialog>
  );
}
