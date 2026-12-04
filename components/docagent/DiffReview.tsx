"use client";

import { playBubbleChime, playSoftAlert } from "@/lib/sound-fx";

export interface DiffChange {
  before: string;
  after: string;
  reason: string;
}

export type ChangeDecision = "pending" | "accepted" | "rejected";

interface DiffReviewProps {
  originalText: string;
  changes: DiffChange[];
  decisions: Record<number, ChangeDecision>;
  finalText: string;
  onDecide: (index: number, decision: ChangeDecision) => void;
  onAcceptAll: () => void;
}

/**
 * Applies only accepted changes in order onto the original text.
 */
export function applyAcceptedChanges(
  originalText: string,
  changes: DiffChange[],
  decisions: Record<number, ChangeDecision>
): string {
  let result = originalText;
  let searchFrom = 0;

  changes.forEach((change, index) => {
    if (decisions[index] !== "accepted" || !change.before) return;
    const matchIndex = result.indexOf(change.before, searchFrom);
    const targetIndex =
      matchIndex !== -1 ? matchIndex : result.indexOf(change.before);
    if (targetIndex === -1) return;

    result =
      result.slice(0, targetIndex) +
      change.after +
      result.slice(targetIndex + change.before.length);
    searchFrom = targetIndex + change.after.length;
  });

  return result;
}

export function DiffReview({
  changes,
  decisions,
  finalText,
  onDecide,
  onAcceptAll,
}: DiffReviewProps) {
  return (
    <section
      aria-labelledby="diff-heading"
      className="ai-card ai-fade-in p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="diff-heading"
            className="font-display text-base font-bold text-[#E6E9F5]"
          >
            Relecture et correction du texte
          </h2>
          <p className="mt-0.5 text-xs text-[#A6B1D0]">
            Accepte ou refuse chaque correction proposée par l&apos;agent Correcteur.
          </p>
        </div>
        {changes.length > 0 && (
          <button
            type="button"
            onClick={onAcceptAll}
            className="ai-gradient-btn min-h-10 rounded-xl px-4 py-2 text-xs font-bold shadow-sm"
          >
            ✓ Tout accepter
          </button>
        )}
      </div>

      {changes.length === 0 ? (
        <p className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
          ✓ Aucune correction nécessaire : ton récit est déjà clair et sans faute.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {changes.map((change, index) => {
            const status = decisions[index] ?? "pending";
            return (
              <li
                key={`${index}-${change.before}`}
                className={`rounded-xl border p-3.5 transition-colors duration-200 ${
                  status === "accepted"
                    ? "border-emerald-400/40 bg-emerald-950/20"
                    : status === "rejected"
                    ? "border-rose-400/35 bg-rose-950/15 opacity-80"
                    : "border-slate-700/70 bg-[#1A233D]/70"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1.5 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <del className="rounded-lg border border-rose-400/35 bg-rose-500/15 px-2.5 py-0.5 font-mono text-xs text-rose-200 line-through">
                        {change.before}
                      </del>
                      <span aria-hidden="true" className="text-[#A6B1D0]">
                        →
                      </span>
                      <ins className="rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-200 no-underline">
                        {change.after}
                      </ins>
                    </div>
                    <p className="text-xs text-[#A6B1D0]">{change.reason}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={status === "accepted"}
                      onClick={() => {
                        playBubbleChime();
                        onDecide(index, "accepted");
                      }}
                      className={`min-h-10 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                        status === "accepted"
                          ? "border-emerald-400 bg-emerald-500 text-[#05120d]"
                          : "border-slate-600 bg-[#0B1020] text-[#E6E9F5] hover:border-emerald-400/60 hover:bg-emerald-500/15"
                      }`}
                    >
                      ✓ Accepter
                    </button>
                    <button
                      type="button"
                      aria-pressed={status === "rejected"}
                      onClick={() => {
                        playSoftAlert();
                        onDecide(index, "rejected");
                      }}
                      className={`min-h-10 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                        status === "rejected"
                          ? "border-rose-400 bg-rose-500 text-white"
                          : "border-slate-600 bg-[#0B1020] text-[#E6E9F5] hover:border-rose-400/60 hover:bg-rose-500/15"
                      }`}
                    >
                      ✕ Refuser
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-4 rounded-xl border border-[#22D3EE]/30 bg-[#0B1020]/75 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#22D3EE]">
          Texte final retenu
        </p>
        <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#E6E9F5]">
          {finalText}
        </p>
      </div>
    </section>
  );
}
