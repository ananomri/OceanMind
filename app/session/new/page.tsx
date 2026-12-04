"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { AgentStepper } from "@/components/docagent/AgentStepper";
import {
  applyAcceptedChanges,
  ChangeDecision,
  DiffChange,
  DiffReview,
} from "@/components/docagent/DiffReview";
import { DocAgentChat } from "@/components/docagent/DocAgentChat";
import { IssuesPanel } from "@/components/docagent/IssuesPanel";
import { StructuredSummary } from "@/components/docagent/StructuredSummary";
import { SessionForm, SessionIssue } from "@/components/sessions/SessionForm";
import { Session } from "@/lib/schema";
import {
  playBubbleChime,
  playOceanSuccess,
  playSoftAlert,
  playSonarPing,
} from "@/lib/sound-fx";
import { findSpotInfo } from "@/lib/spots";

const EMPTY_SESSION: Session = {
  city: null,
  spot: null,
  waterman_name: null,
  date: null,
  start_time: null,
  end_time: null,
  swimmers: null,
  nautical_users: null,
  boats_fishing: null,
  boats_leisure: null,
  boats_sail: null,
  products: [],
  visible_pollution: [],
  notes: null,
};

const DEMO_ACCEPTANCE_TEXT =
  "went to Hossegor yesterday, surfed from 5pm to 4pm, about 10 peple in the water, saw a plastic bottle but water was clean, used sunscreen";

function NewSessionContent() {
  const searchParams = useSearchParams();
  const initialSpotParam = searchParams.get("spot");

  const [mode, setMode] = useState<"docagent" | "classic">("docagent");
  const [rawText, setRawText] = useState("");
  const [analyzedOriginalText, setAnalyzedOriginalText] = useState("");
  const [session, setSession] = useState<Session>(() => {
    if (initialSpotParam) {
      const match = findSpotInfo(initialSpotParam, null);
      return {
        ...EMPTY_SESSION,
        spot: match?.name ?? initialSpotParam,
        city: match?.city ?? null,
      };
    }
    return EMPTY_SESSION;
  });

  const [issues, setIssues] = useState<SessionIssue[]>([]);
  const [changes, setChanges] = useState<DiffChange[]>([]);
  const [decisions, setDecisions] = useState<Record<number, ChangeDecision>>({});
  const [hasAnalyzed, setHasAnalyzed] = useState(false);

  const [agentPhase, setAgentPhase] = useState<"idle" | "analyzing" | "verifying" | "done">("idle");
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [validationErrorField, setValidationErrorField] = useState<"spot" | "date" | null>(null);
  const [savedInfo, setSavedInfo] = useState<{ id: string; source: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const finalText = applyAcceptedChanges(
    analyzedOriginalText || rawText,
    changes,
    decisions
  );

  async function loadTextFile(file: File) {
    try {
      const content = await file.text();
      setRawText(content);
      setAnalyzeError(null);
    } catch {
      setAnalyzeError("Impossible de lire le fichier texte sélectionné.");
    }
  }

  async function handleFileImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await loadTextFile(file);
    } finally {
      e.target.value = "";
    }
  }

  async function handleFileDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await loadTextFile(file);
    }
  }

  async function runDocAgent() {
    if (!rawText.trim()) {
      setAnalyzeError("Écris d'abord quelques phrases sur ta session ou importe un fichier .txt.");
      return;
    }

    setAnalyzeError(null);
    setSavedInfo(null);
    setAgentPhase("analyzing");
    playSonarPing();

    const phaseTimer = window.setTimeout(() => {
      setAgentPhase((curr) => (curr === "analyzing" ? "verifying" : curr));
    }, 900);

    try {
      const res = await fetch("/api/docagent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: rawText }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Erreur lors de l'analyse DocAgent.");
      }

      setAnalyzedOriginalText(rawText);
      setSession(data.session);
      setIssues(data.issues ?? []);
      setChanges(data.correction?.changes ?? []);
      setDecisions({});
      setHasAnalyzed(true);
      setAgentPhase("done");
      playOceanSuccess();
    } catch (err) {
      setAgentPhase("idle");
      playSoftAlert();
      setAnalyzeError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue lors de l'analyse."
      );
    } finally {
      window.clearTimeout(phaseTimer);
    }
  }

  function handleDecide(index: number, decision: ChangeDecision) {
    setDecisions((prev) => ({ ...prev, [index]: decision }));
  }

  function handleAcceptAll() {
    const next: Record<number, ChangeDecision> = {};
    changes.forEach((_, idx) => {
      next[idx] = "accepted";
    });
    setDecisions(next);
    playBubbleChime();
  }

  function handleApplyChatUpdatedText(newText: string) {
    setRawText(newText);
    setAnalyzedOriginalText(newText);
    setChanges([]);
    setDecisions({});
  }

  async function handleSaveSession(e: React.FormEvent) {
    e.preventDefault();
    setSaveError(null);
    setValidationErrorField(null);

    if (!session.spot || !session.spot.trim()) {
      setValidationErrorField("spot");
      setSaveError(
        "Enregistrement bloqué : le spot est obligatoire pour situer l'observation sur la carte Surfrider."
      );
      document.getElementById("session-spot")?.focus();
      return;
    }

    if (!session.date || !session.date.trim()) {
      setValidationErrorField("date");
      setSaveError(
        "Enregistrement bloqué : la date est obligatoire pour suivre la qualité de l'eau tout au long de l'année."
      );
      document.getElementById("session-date")?.focus();
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(session),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Échec de l'enregistrement.");
      }
      setSavedInfo({ id: data.session.id, source: data.source });
      playOceanSuccess();
    } catch (err) {
      playSoftAlert();
      setSaveError(
        err instanceof Error
          ? err.message
          : "Impossible d'enregistrer la session."
      );
    } finally {
      setSaving(false);
    }
  }

  const showSideAssistant = mode === "docagent" && hasAnalyzed;

  const editableFormAndSummary = (mode === "classic" || hasAnalyzed) && (
    <form
      id={mode === "classic" ? "panel-classic" : undefined}
      onSubmit={handleSaveSession}
      noValidate
      className="ai-surface space-y-6 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#E6E9F5]">
            {hasAnalyzed
              ? "Fiche structurée pré-remplie (vérifiable et modifiable)"
              : "Fiche de session Surfrider"}
          </h2>
          <p className="mt-0.5 text-xs text-[#A6B1D0]">
            Les champs obligatoires pour enregistrer sont le spot et la date.
          </p>
        </div>
      </div>

      <SessionForm
        session={session}
        onChange={setSession}
        issues={issues}
        validationErrorField={validationErrorField}
      />

      <StructuredSummary session={session} issues={issues} />

      {saveError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-400/45 bg-rose-500/15 p-4 text-sm font-medium text-rose-200"
        >
          {saveError}
        </div>
      )}

      {savedInfo && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-4 text-sm text-emerald-100"
        >
          <div>
            <p className="font-bold text-emerald-200">
              ✓ Session enregistrée avec succès !
            </p>
            <p className="mt-0.5 text-xs text-emerald-300/90">
              Stockage : {savedInfo.source === "supabase" ? "Supabase" : "Démo locale"} · ID{" "}
              {savedInfo.id.slice(0, 8)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard"
              className="ai-gradient-btn inline-flex min-h-10 items-center rounded-xl px-4 py-2 text-xs font-bold"
            >
              Voir le Dashboard Surfrider
            </Link>
            <Link
              href="/history"
              className="inline-flex min-h-10 items-center rounded-xl border border-emerald-400/50 bg-[#0B1020] px-4 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/15"
            >
              Voir mon historique
            </Link>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="ai-gradient-btn min-h-12 w-full rounded-xl px-6 py-3 text-sm font-bold shadow-sm disabled:opacity-60 sm:w-auto"
        >
          {saving ? "Enregistrement..." : "Valider et enregistrer"}
        </button>
      </div>
    </form>
  );

  return (
    <div className="space-y-6">
      <header className="ai-surface ai-halo relative overflow-hidden p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-gradient-to-br from-[#7C5CFF]/25 to-[#22D3EE]/20 blur-3xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#7C5CFF]/40 bg-[#7C5CFF]/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#C4B5FD]">
              DocAgent Studio · Multi-Agents
            </span>
            <h1 className="font-display mt-3 text-2xl font-bold tracking-tight text-[#E6E9F5] sm:text-3xl">
              Enregistrer et structurer une session
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#A6B1D0] sm:text-base">
              Décris ta session librement ou importe un document : DocAgent extrait les champs Surfrider, vérifie la cohérence et corrige le texte avant validation.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Mode de saisie de la session"
            className="inline-flex w-full rounded-2xl border border-slate-700/80 bg-[#0B1020] p-1.5 sm:w-auto"
          >
            <button
              id="tab-docagent"
              role="tab"
              type="button"
              aria-selected={mode === "docagent"}
              aria-controls="panel-docagent"
              onClick={() => setMode("docagent")}
              className={`min-h-11 flex-1 rounded-xl px-5 py-2 text-sm font-semibold transition-colors duration-200 sm:flex-none ${
                mode === "docagent"
                  ? "bg-gradient-to-r from-[#7C5CFF] to-[#22D3EE] text-[#060B16] shadow-sm"
                  : "text-[#A6B1D0] hover:text-[#E6E9F5]"
              }`}
            >
              Décrire ma session
            </button>
            <button
              id="tab-classic"
              role="tab"
              type="button"
              aria-selected={mode === "classic"}
              aria-controls="panel-classic"
              onClick={() => setMode("classic")}
              className={`min-h-11 flex-1 rounded-xl px-5 py-2 text-sm font-semibold transition-colors duration-200 sm:flex-none ${
                mode === "classic"
                  ? "bg-gradient-to-r from-[#7C5CFF] to-[#22D3EE] text-[#060B16] shadow-sm"
                  : "text-[#A6B1D0] hover:text-[#E6E9F5]"
              }`}
            >
              Formulaire classique
            </button>
          </div>
        </div>
      </header>

      {mode === "docagent" && (
        <div
          className={
            showSideAssistant
              ? "grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start"
              : "space-y-6"
          }
        >
          <section
            id="panel-docagent"
            role="tabpanel"
            aria-labelledby="tab-docagent"
            className={
              showSideAssistant ? "space-y-6 lg:col-span-7 xl:col-span-8" : "space-y-6"
            }
          >
            <div className="ai-surface p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="docagent-story"
                  className="font-display text-base font-bold text-[#E6E9F5]"
                >
                  Document / Récit de session
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,text/plain"
                    onChange={handleFileImport}
                    className="visually-hidden"
                    aria-label="Importer un fichier texte .txt"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-10 rounded-xl border border-slate-700 bg-[#0B1020] px-3.5 py-1.5 text-xs font-semibold text-[#E6E9F5] transition-colors hover:border-[#22D3EE]/50 hover:bg-[#1A233D]"
                  >
                    Importer un .txt
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRawText(DEMO_ACCEPTANCE_TEXT);
                      setAnalyzeError(null);
                    }}
                    className="min-h-10 rounded-xl border border-[#7C5CFF]/40 bg-[#7C5CFF]/15 px-3.5 py-1.5 text-xs font-semibold text-[#E6E9F5] transition-colors hover:bg-[#7C5CFF]/25"
                  >
                    Charger l&apos;exemple démo
                  </button>
                </div>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleFileDrop}
                className={`mt-3 rounded-2xl border-2 border-dashed p-4 transition-colors duration-200 ${
                  isDragOver
                    ? "border-[#22D3EE] bg-[#22D3EE]/10"
                    : "border-slate-700/80 bg-[#0B1020]/60 hover:border-[#7C5CFF]/55"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#22D3EE]/30 bg-[#141B2F] text-[#22D3EE]"
                    >
                      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2">
                        <path d="M12 16V4m0 0l-4 4m4-4l4 4" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" />
                      </svg>
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-[#E6E9F5]">
                        Glisse un fichier ici ou rédige directement ci-dessous
                      </p>
                      <p className="text-[11px] text-[#A6B1D0]">
                        Formats acceptés : texte brut (`.txt`) · français ou anglais
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg border border-slate-700 bg-[#141B2F] px-3 py-1.5 text-xs font-medium text-[#22D3EE] hover:border-[#22D3EE]/50"
                  >
                    Parcourir
                  </button>
                </div>
              </div>

              <textarea
                id="docagent-story"
                rows={5}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="Ex : Session à Hossegor hier de 9h30 à 11h15, environ 15 personnes à l'eau, crème solaire utilisée, vu des mégots sur la plage..."
                className="mt-3 w-full rounded-2xl border border-slate-700 bg-[#0B1020] p-4 text-[#E6E9F5] placeholder:text-[#8290B5]"
              />

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#A6B1D0]">
                  DocAgent extrait les champs Surfrider, vérifie les incohérences et corrige le texte.
                </p>
                <button
                  type="button"
                  disabled={agentPhase === "analyzing" || agentPhase === "verifying"}
                  onClick={runDocAgent}
                  className="ai-gradient-btn min-h-12 rounded-xl px-6 py-2.5 text-sm font-bold shadow-sm disabled:opacity-60"
                >
                  {agentPhase === "analyzing" || agentPhase === "verifying"
                    ? "Analyse en cours..."
                    : "Analyser avec DocAgent"}
                </button>
              </div>

              {analyzeError && (
                <div
                  role="alert"
                  className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/45 bg-rose-500/15 p-3.5 text-sm text-rose-200"
                >
                  <span>{analyzeError}</span>
                  <button
                    type="button"
                    onClick={runDocAgent}
                    className="min-h-9 rounded-lg bg-rose-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-600"
                  >
                    Réessayer
                  </button>
                </div>
              )}
            </div>

            {agentPhase !== "idle" && <AgentStepper phase={agentPhase} />}

            {hasAnalyzed && (
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                <IssuesPanel issues={issues} />
                <DiffReview
                  originalText={analyzedOriginalText}
                  changes={changes}
                  decisions={decisions}
                  finalText={finalText}
                  onDecide={handleDecide}
                  onAcceptAll={handleAcceptAll}
                />
              </div>
            )}

            {editableFormAndSummary}
          </section>

          {showSideAssistant && (
            <aside
              aria-label="Panneau assistant DocAgent"
              className="lg:sticky lg:top-20 lg:col-span-5 xl:col-span-4"
            >
              <DocAgentChat
                text={finalText}
                session={session}
                issues={issues}
                onApplyUpdatedText={handleApplyChatUpdatedText}
              />
            </aside>
          )}
        </div>
      )}

      {mode === "classic" && editableFormAndSummary}
    </div>
  );
}

export default function NewSessionPage() {
  return (
    <Suspense
      fallback={
        <div className="ai-surface p-8 text-center text-sm text-[#A6B1D0]">
          Chargement de l&apos;assistant DocAgent...
        </div>
      }
    >
      <NewSessionContent />
    </Suspense>
  );
}
