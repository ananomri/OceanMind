"use client";

import { SessionIssue } from "@/components/sessions/SessionForm";

interface IssuesPanelProps {
  issues: SessionIssue[];
}

const ISSUE_META: Record<
  SessionIssue["type"],
  {
    label: string;
    severity: string;
    icon: string;
    badgeClass: string;
    cardClass: string;
  }
> = {
  invalid: {
    label: "Valeur invalide",
    severity: "Critique",
    icon: "⛔",
    badgeClass: "border-rose-400/40 bg-rose-500/15 text-rose-200",
    cardClass: "border-rose-500/35 bg-rose-950/25",
  },
  contradiction: {
    label: "Contradiction",
    severity: "Élevée",
    icon: "⚡",
    badgeClass: "border-amber-400/40 bg-amber-500/15 text-amber-200",
    cardClass: "border-amber-500/35 bg-amber-950/20",
  },
  missing: {
    label: "Information manquante",
    severity: "À compléter",
    icon: "🔎",
    badgeClass: "border-amber-300/35 bg-amber-500/10 text-amber-100",
    cardClass: "border-amber-400/30 bg-[#1A233D]/85",
  },
};

export function IssuesPanel({ issues }: IssuesPanelProps) {
  return (
    <section
      aria-labelledby="issues-heading"
      className="ai-card ai-fade-in p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="issues-heading"
          className="font-display text-base font-bold text-[#E6E9F5]"
        >
          Incohérences et infos manquantes
        </h2>
        <span
          className={`rounded-full border px-3 py-1 text-xs font-semibold ${
            issues.length === 0
              ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
              : "border-amber-400/35 bg-amber-500/15 text-amber-200"
          }`}
        >
          {issues.length} point{issues.length > 1 ? "s" : ""} détecté
          {issues.length > 1 ? "s" : ""}
        </span>
      </div>

      {issues.length === 0 ? (
        <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-4 text-sm font-medium text-emerald-200">
          <span aria-hidden="true">✅</span>
          <span>Aucune incohérence ni donnée manquante détectée.</span>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {issues.map((issue, idx) => {
            const meta = ISSUE_META[issue.type] ?? ISSUE_META.missing;
            return (
              <li
                key={`${issue.field}-${issue.type}-${idx}`}
                className={`rounded-xl border p-3.5 transition-colors duration-200 ${meta.cardClass}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                    >
                      <span aria-hidden="true">{meta.icon}</span>
                      <span>{meta.label}</span>
                    </span>
                    <span className="rounded-full border border-slate-700 bg-[#0B1020]/70 px-2 py-0.5 text-[11px] font-medium text-[#A6B1D0]">
                      Gravité : {meta.severity}
                    </span>
                  </div>
                  <code className="rounded-md border border-slate-700/80 bg-[#0B1020] px-2 py-0.5 font-mono text-xs font-semibold text-[#22D3EE]">
                    {issue.field}
                  </code>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#E6E9F5]">
                  {issue.message}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
