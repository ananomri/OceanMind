import { NextResponse } from "next/server";
import { chatWithDocAgent } from "@/lib/agents";
import { GeminiError } from "@/lib/gemini";
import { IssueSchema, SessionSchema } from "@/lib/schema";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const text = typeof body?.text === "string" ? body.text : "";

    if (!message) {
      return NextResponse.json(
        { error: "Le message est requis." },
        { status: 400 }
      );
    }

    const session = SessionSchema.parse(body?.session);
    const issues = Array.isArray(body?.issues)
      ? body.issues.map((i: unknown) => IssueSchema.parse(i))
      : [];

    const result = await chatWithDocAgent({ text, session, issues, message });
    return NextResponse.json(result);
  } catch (e: unknown) {
    console.error("DocAgent chat error:", e);
    if (e instanceof GeminiError) {
      return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
    }
    const message =
      e instanceof Error ? e.message : "Erreur lors de l'échange avec DocAgent.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
