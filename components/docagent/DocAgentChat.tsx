"use client";

import { useState } from "react";
import { Session } from "@/lib/schema";
import { SessionIssue } from "@/components/sessions/SessionForm";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  updatedText?: string | null;
}

interface DocAgentChatProps {
  text: string;
  session: Session;
  issues: SessionIssue[];
  onApplyUpdatedText: (newText: string) => void;
}

const QUICK_PROMPTS = [
  "Qu'est-ce qui manque ?",
  "Raccourcis le texte",
  "Fais un résumé",
  "Traduis en anglais",
];

export function DocAgentChat({
  text,
  session,
  issues,
  onApplyUpdatedText,
}: DocAgentChatProps) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendMessage(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    setError(null);
    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/docagent/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          session,
          issues,
          message: trimmed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erreur lors de la discussion avec DocAgent.");
      }
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply,
          updatedText: data.updated_text ?? null,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Impossible de joindre DocAgent."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-labelledby="chat-heading"
      className="ai-surface ai-halo flex flex-col p-5"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3.5">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7C5CFF] to-[#22D3EE] text-[#060B16] shadow-sm"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2.2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" strokeLinejoin="round" />
            </svg>
          </span>
          <div>
            <h2
              id="chat-heading"
              className="font-display text-base font-bold text-[#E6E9F5]"
            >
              Discuter avec DocAgent
            </h2>
            <p className="text-xs text-[#A6B1D0]">
              Assistant IA contextuel sur ton document
            </p>
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-[#A6B1D0]">
        Pose une question sur ta fiche ou demande une reformulation, un résumé ou une traduction.
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={loading}
            onClick={() => sendMessage(prompt)}
            className="min-h-9 rounded-full border border-[#7C5CFF]/35 bg-[#7C5CFF]/15 px-3 py-1 text-xs font-medium text-[#E6E9F5] transition-colors duration-150 hover:border-[#22D3EE]/50 hover:bg-[#22D3EE]/15 disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      <div
        aria-live="polite"
        className="mt-4 max-h-96 min-h-44 flex-1 space-y-3 overflow-y-auto rounded-2xl border border-slate-800 bg-[#0B1020]/80 p-3.5"
      >
        {messages.length === 0 && !loading ? (
          <div className="flex h-full min-h-32 flex-col items-center justify-center text-center text-xs text-[#A6B1D0]">
            <p className="font-medium text-[#E6E9F5]">
              Prêt à t&apos;aider sur cette session
            </p>
            <p className="mt-1 max-w-xs">
              Utilise un raccourci ci-dessus ou pose ta propre question ci-dessous.
            </p>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={idx}
              className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                msg.role === "user"
                  ? "ml-6 border border-[#7C5CFF]/40 bg-gradient-to-br from-[#7C5CFF]/25 to-[#22D3EE]/15 text-[#E6E9F5]"
                  : "mr-6 border border-slate-700/80 bg-[#141B2F] text-[#E6E9F5]"
              }`}
            >
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#A6B1D0]">
                {msg.role === "user" ? "Vous" : "DocAgent"}
              </p>
              <p className="whitespace-pre-wrap">{msg.content}</p>
              {msg.updatedText && (
                <div className="mt-3 rounded-xl border border-[#22D3EE]/35 bg-[#0B1020]/85 p-3 text-xs text-[#E6E9F5]">
                  <p className="font-semibold text-[#22D3EE]">Texte proposé :</p>
                  <p className="mt-1 whitespace-pre-wrap leading-relaxed">
                    {msg.updatedText}
                  </p>
                  <button
                    type="button"
                    onClick={() => onApplyUpdatedText(msg.updatedText!)}
                    className="ai-gradient-btn mt-2.5 min-h-9 rounded-lg px-3.5 py-1.5 text-xs font-bold"
                  >
                    Appliquer ce texte
                  </button>
                </div>
              )}
            </div>
          ))
        )}

        {loading && (
          <div
            role="status"
            className="mr-6 flex items-center gap-2 rounded-2xl border border-slate-700/80 bg-[#141B2F] px-3.5 py-2.5 text-xs text-[#A6B1D0]"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-2 w-2 rounded-full bg-[#22D3EE] motion-safe:animate-pulse"
            />
            <span>DocAgent analyse et rédige sa réponse...</span>
          </div>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-rose-400/40 bg-rose-500/15 p-3 text-xs font-medium text-rose-200"
        >
          {error}
        </p>
      )}

      <div className="mt-3.5 flex gap-2">
        <label htmlFor="docagent-chat-input" className="visually-hidden">
          Message pour DocAgent
        </label>
        <input
          id="docagent-chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              sendMessage(input);
            }
          }}
          placeholder="Ex : Qu'est-ce qui manque ? Raccourcis..."
          className="min-h-12 flex-1 rounded-xl border border-slate-700 bg-[#0B1020] px-3.5 py-2 text-[#E6E9F5] placeholder:text-[#8290B5]"
        />
        <button
          type="button"
          disabled={loading || !input.trim()}
          onClick={() => sendMessage(input)}
          className="ai-gradient-btn min-h-12 rounded-xl px-4 py-2 text-sm font-bold disabled:opacity-50"
        >
          {loading ? "Envoi..." : "Envoyer"}
        </button>
      </div>
    </section>
  );
}
