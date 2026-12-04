import { NextResponse } from "next/server";
import { connection } from "next/server";
import { listSessions, saveSession } from "@/lib/sessions";

export async function GET() {
  try {
    await connection();
    const result = await listSessions();
    return NextResponse.json(result);
  } catch (err) {
    console.error("GET /api/sessions error:", err);
    return NextResponse.json(
      { error: "Impossible de charger les sessions." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (!body?.spot || !String(body.spot).trim()) {
      return NextResponse.json(
        { error: "Le spot est obligatoire pour enregistrer une session." },
        { status: 400 }
      );
    }
    if (!body?.date || !String(body.date).trim()) {
      return NextResponse.json(
        { error: "La date est obligatoire pour enregistrer une session." },
        { status: 400 }
      );
    }

    const result = await saveSession(body);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    console.error("POST /api/sessions error:", err);
    const message =
      err instanceof Error
        ? err.message
        : "Impossible d'enregistrer la session.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
