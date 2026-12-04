import { NextResponse } from "next/server";
import { analyze, verify, correct } from "@/lib/agents";
import { GeminiError } from "@/lib/gemini";

export async function POST(req: Request) {
  try {
    const { text } = await req.json();
    if (!text || typeof text !== "string" || !text.trim()) {
      return NextResponse.json(
        { error: "Le texte de description est requis." },
        { status: 400 }
      );
    }

    const session = await analyze(text);

    // Verifier and Corrector are independent, so run them in parallel
    const [verification, correction] = await Promise.all([
      verify(text, session),
      correct(text),
    ]);

    // Deterministic checks on top of the AI (never trust the LLM alone for logic)
    const issues = [...verification.issues];
    if (session.start_time && session.end_time && session.end_time <= session.start_time) {
      const alreadyFlagged = issues.some(
        (issue) => issue.field === "end_time" && issue.type === "invalid"
      );
      if (!alreadyFlagged) {
        issues.push({
          field: "end_time",
          type: "invalid",
          message: `L'heure de fin (${session.end_time}) doit être postérieure à l'heure de début (${session.start_time}).`,
        });
      }
    }

    if (!session.spot && !issues.some((i) => i.field === "spot")) {
      issues.push({
        field: "spot",
        type: "missing",
        message: "Le nom du spot est manquant (obligatoire pour enregistrer).",
      });
    }

    if (!session.date && !issues.some((i) => i.field === "date")) {
      issues.push({
        field: "date",
        type: "missing",
        message: "La date de la session est manquante (obligatoire pour enregistrer).",
      });
    }

    return NextResponse.json({ session, issues, correction });
  } catch (e: unknown) {
    console.error("DocAgent route error:", e);
    if (e instanceof GeminiError) {
      return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
    }
    const message = e instanceof Error ? e.message : "DocAgent failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
