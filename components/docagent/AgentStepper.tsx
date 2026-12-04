"use client";

interface AgentStepperProps {
  phase: "analyzing" | "verifying" | "done";
}

const AGENTS = [
  {
    id: "analyzer",
    name: "Analyseur",
    role: "Extraction des champs Surfrider & résolution des dates",
    accentBorder: "border-[#7C5CFF]/45",
    accentBg: "bg-[#7C5CFF]/15 text-[#C4B5FD]",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2">
        <path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h6m0 0h4a2 2 0 0 1 2 2v4m0 6v4a2 2 0 0 1-2 2h-4m-6 0H5a2 2 0 0 1-2-2v-4" strokeLinecap="round" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ),
  },
  {
    id: "verifier",
    name: "Vérificateur",
    role: "Détection des contradictions, oublis et anomalies horaires",
    accentBorder: "border-[#22D3EE]/45",
    accentBg: "bg-[#22D3EE]/15 text-[#67E8F9]",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2">
        <path d="M12 3l7 4v5c0 5-3.5 8.5-7 9-3.5-.5-7-4-7-9V7l7-4z" strokeLinejoin="round" />
        <path d="M9.5 12l1.8 1.8 3.5-3.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "corrector",
    name: "Correcteur",
    role: "Correction orthographique et grammaticale avec suivi",
    accentBorder: "border-emerald-400/45",
    accentBg: "bg-emerald-500/15 text-emerald-300",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2">
        <path d="M12 20h9" strokeLinecap="round" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" strokeLinejoin="round" />
      </svg>
    ),
  },
] as const;

export function AgentStepper({ phase }: AgentStepperProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="ai-surface ai-fade-in p-4 sm:p-5"
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full bg-gradient-to-r from-[#7C5CFF] to-[#22D3EE]"
          />
          <p className="font-display text-sm font-bold text-[#E6E9F5]">
            Pipeline multi-agents DocAgent
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-semibold ${
            phase === "done"
              ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-300"
              : "border-[#22D3EE]/35 bg-[#22D3EE]/10 text-[#67E8F9]"
          }`}
        >
          <span aria-hidden="true">{phase === "done" ? "✓" : "•"}</span>
          <span>{phase === "done" ? "Analyse terminée" : "Traitement en cours..."}</span>
        </span>
      </div>

      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {AGENTS.map((agent, index) => {
          const isDone =
            phase === "done" || (phase === "verifying" && index === 0);
          const isActive =
            (phase === "analyzing" && index === 0) ||
            (phase === "verifying" && index > 0);

          const statusLabel = isDone
            ? "Terminé"
            : isActive
            ? "En cours"
            : "En attente";

          return (
            <li
              key={agent.id}
              className={`rounded-2xl border p-3.5 transition-colors duration-200 ${
                isDone
                  ? "border-emerald-400/35 bg-[#141B2F]"
                  : isActive
                  ? `${agent.accentBorder} bg-[#1A233D] ai-halo`
                  : "border-slate-800 bg-[#141B2F]/60 opacity-80"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${agent.accentBg} ${
                      isActive ? "motion-safe:animate-pulse" : ""
                    }`}
                  >
                    {agent.icon}
                  </span>
                  <span className="font-display text-sm font-bold text-[#E6E9F5]">
                    {agent.name}
                  </span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    isDone
                      ? "bg-emerald-500/15 text-emerald-300"
                      : isActive
                      ? "bg-[#22D3EE]/15 text-[#67E8F9]"
                      : "bg-slate-800 text-[#A6B1D0]"
                  }`}
                >
                  {isDone ? "✓ " : isActive ? "⋯ " : ""}
                  {statusLabel}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#A6B1D0]">
                {agent.role}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
