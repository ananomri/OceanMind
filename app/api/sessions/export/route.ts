import { connection, NextResponse } from "next/server";
import { SessionSchema } from "@/lib/schema";
import { listSessions } from "@/lib/sessions";
import { sessionsToCsv, sessionToMarkdown } from "@/lib/session-utils";

function buildAttachmentResponse(
  body: string,
  filename: string,
  mimeType: string
) {
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": mimeType,
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

function buildSlug(date?: string | null, spot?: string | null): string {
  return `${date || "session"}-${(spot || "spot")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, "-")}`;
}

export async function GET(req: Request) {
  await connection();
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    const format = url.searchParams.get("format") === "md" ? "md" : "csv";

    const { sessions } = await listSessions();
    const targetSessions = id
      ? sessions.filter((s) => s.id === id)
      : sessions;

    if (id && targetSessions.length === 0) {
      return NextResponse.json(
        { error: "Session introuvable." },
        { status: 404 }
      );
    }

    if (format === "md") {
      const target = targetSessions[0];
      if (!target) {
        return NextResponse.json(
          { error: "Aucune session à exporter." },
          { status: 404 }
        );
      }
      const md = sessionToMarkdown(target);
      return buildAttachmentResponse(
        md,
        `oceanmind-${buildSlug(target.date, target.spot)}.md`,
        "text/markdown; charset=utf-8"
      );
    }

    const csv = `\uFEFF${sessionsToCsv(targetSessions)}`;
    const filename =
      id && targetSessions[0]
        ? `oceanmind-${buildSlug(targetSessions[0].date, targetSessions[0].spot)}.csv`
        : `oceanmind-surfrider-sessions-${new Date().toISOString().slice(0, 10)}.csv`;

    return buildAttachmentResponse(csv, filename, "text/csv; charset=utf-8");
  } catch (err) {
    console.error("GET /api/sessions/export error:", err);
    return NextResponse.json(
      { error: "Impossible d'exporter les sessions en CSV." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const rawPayload = formData.get("payload");
    if (typeof rawPayload !== "string") {
      return NextResponse.json({ error: "Payload manquant." }, { status: 400 });
    }

    const parsedPayload = JSON.parse(rawPayload) as {
      session: unknown;
      issues?: Array<{ field: string; type: string; message: string }>;
      format?: "csv" | "md";
    };

    const session = SessionSchema.parse(parsedPayload.session);
    const format = parsedPayload.format === "md" ? "md" : "csv";
    const slug = buildSlug(session.date, session.spot);

    if (format === "md") {
      const md = sessionToMarkdown(session, parsedPayload.issues ?? []);
      return buildAttachmentResponse(
        md,
        `oceanmind-${slug}.md`,
        "text/markdown; charset=utf-8"
      );
    }

    const csv = `\uFEFF${sessionsToCsv([session])}`;
    return buildAttachmentResponse(
      csv,
      `oceanmind-${slug}.csv`,
      "text/csv; charset=utf-8"
    );
  } catch (err) {
    console.error("POST /api/sessions/export error:", err);
    return NextResponse.json(
      { error: "Impossible d'exporter la session." },
      { status: 400 }
    );
  }
}
