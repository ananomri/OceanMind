"use client";

import { useState } from "react";
import { Session } from "@/lib/schema";
import {
  computeDurationMinutes,
  formatDuration,
  PRODUCT_LABELS,
} from "@/lib/session-utils";
import { playBubbleChime } from "@/lib/sound-fx";
import { SessionIssue } from "@/components/sessions/SessionForm";

interface StructuredSummaryProps {
  session: Session;
  issues: SessionIssue[];
}

function submitExportForm(
  session: Session,
  issues: SessionIssue[],
  format: "csv" | "md"
) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = "/api/sessions/export";
  form.style.display = "none";

  const input = document.createElement("input");
  input.type = "hidden";
  input.name = "payload";
  input.value = JSON.stringify({ session, issues, format });
  form.appendChild(input);

  document.body.appendChild(form);
  form.submit();
  document.body.removeChild(form);
}

export function StructuredSummary({ session, issues }: StructuredSummaryProps) {
  const [showJson, setShowJson] = useState(false);

  const durationMins = computeDurationMinutes(
    session.start_time,
    session.end_time
  );
  const durationLabel = formatDuration(durationMins);
  const totalBoats =
    (session.boats_fishing ?? 0) +
    (session.boats_leisure ?? 0) +
    (session.boats_sail ?? 0);

  function handleExportMarkdown() {
    playBubbleChime();
    submitExportForm(session, issues, "md");
  }

  function handleExportCsv() {
    playBubbleChime();
    submitExportForm(session, issues, "csv");
  }

  return (
    <section
      aria-labelledby="summary-heading"
      className="ai-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h2
            id="summary-heading"
            className="font-display text-lg font-bold text-[#E6E9F5]"
          >
            Synthèse structurée
          </h2>
          <p className="mt-0.5 text-xs text-[#A6B1D0]">
            Document prêt pour l&apos;archivage et le partage Surfrider
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="min-h-11 rounded-xl border border-slate-700 bg-[#0B1020] px-4 py-2 text-xs font-semibold text-[#E6E9F5] transition-colors hover:border-[#7C5CFF]/60 hover:bg-[#1A233D]"
          >
            Télécharger en Markdown
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="ai-gradient-btn inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-sm"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2.2" aria-hidden="true">
              <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Télécharger en CSV</span>
          </button>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-3.5 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-[#0B1020]/70 p-3.5">
          <dt className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
            Spot &amp; Date
          </dt>
          <dd className="mt-1.5 font-semibold text-[#E6E9F5]">
            {session.spot || "Non précisé"} · {session.date || "Date manquante"}
          </dd>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0B1020]/70 p-3.5">
          <dt className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
            Durée
          </dt>
          <dd className="mt-1.5 font-semibold text-[#22D3EE]">
            {session.start_time || "?"} → {session.end_time || "?"} ({durationLabel})
          </dd>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0B1020]/70 p-3.5">
          <dt className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
            Fréquentation
          </dt>
          <dd className="mt-1.5 font-semibold text-[#E6E9F5]">
            {session.swimmers ?? 0} baigneurs · {session.nautical_users ?? 0} nautiques ·{" "}
            {totalBoats} bateaux
          </dd>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0B1020]/70 p-3.5">
          <dt className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
            Produits utilisés
          </dt>
          <dd className="mt-1.5 text-[#E6E9F5]">
            {session.products.length > 0
              ? session.products.map((p) => PRODUCT_LABELS[p] ?? p).join(", ")
              : "Aucun produit déclaré"}
          </dd>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0B1020]/70 p-3.5">
          <dt className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
            Pollutions visibles
          </dt>
          <dd className="mt-1.5 text-[#E6E9F5]">
            {session.visible_pollution.length > 0
              ? session.visible_pollution.join(", ")
              : "Aucune pollution visible"}
          </dd>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#0B1020]/70 p-3.5">
          <dt className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
            Points de vigilance
          </dt>
          <dd
            className={`mt-1.5 font-semibold ${
              issues.length === 0 ? "text-emerald-300" : "text-amber-300"
            }`}
          >
            {issues.length === 0
              ? "✓ Aucun problème détecté"
              : `⚠ ${issues.length} alerte${issues.length > 1 ? "s" : ""} à vérifier`}
          </dd>
        </div>
      </dl>

      <div className="mt-4">
        <button
          type="button"
          aria-expanded={showJson}
          onClick={() => setShowJson((v) => !v)}
          className="text-xs font-semibold text-[#22D3EE] underline-offset-4 hover:underline"
        >
          {showJson ? "Masquer l'objet JSON brut" : "Afficher l'objet JSON structuré"}
        </button>
        {showJson && (
          <pre className="mt-2.5 overflow-x-auto rounded-xl border border-slate-800 bg-[#070B16] p-4 font-mono text-xs text-[#67E8F9]">
            {JSON.stringify(session, null, 2)}
          </pre>
        )}
      </div>
    </section>
  );
}
