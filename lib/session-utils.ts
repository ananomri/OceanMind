import { PRODUCTS, Session } from "@/lib/schema";

export interface StoredSession extends Session {
  id: string;
  created_at: string;
  lat: number | null;
  lng: number | null;
}

export type ProductKey = (typeof PRODUCTS)[number];

export const PRODUCT_LABELS: Record<ProductKey, string> = {
  sunscreen: "Crème solaire",
  perfume_deodorant: "Parfum / Déodorant",
  moisturizer: "Crème hydratante",
  makeup: "Maquillage",
  fuel: "Carburant / Huile",
  cigarette: "Cigarette / Tabac",
  fertilizer_pesticide: "Engrais / Pesticide",
  paint: "Peinture / Vernis",
  other: "Autre produit",
};

/**
 * Computes session duration in minutes from HH:MM start and end times.
 * Returns null if missing, malformed, or end is not after start.
 */
export function computeDurationMinutes(
  startTime?: string | null,
  endTime?: string | null
): number | null {
  if (!startTime || !endTime) return null;
  const startMatch = /^(\d{1,2}):(\d{2})$/.exec(startTime.trim());
  const endMatch = /^(\d{1,2}):(\d{2})$/.exec(endTime.trim());
  if (!startMatch || !endMatch) return null;

  const startMins = Number(startMatch[1]) * 60 + Number(startMatch[2]);
  const endMins = Number(endMatch[1]) * 60 + Number(endMatch[2]);
  if (Number.isNaN(startMins) || Number.isNaN(endMins) || endMins <= startMins) {
    return null;
  }
  return endMins - startMins;
}

export function formatDuration(minutes: number | null): string {
  if (minutes === null || minutes <= 0) return "Durée inconnue";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs} h`;
  return `${hrs} h ${String(mins).padStart(2, "0")}`;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function sessionsToCsv(sessions: Array<Session & { id?: string; lat?: number | null; lng?: number | null }>): string {
  const headers = [
    "id",
    "date",
    "start_time",
    "end_time",
    "duration_minutes",
    "spot",
    "city",
    "waterman_name",
    "swimmers",
    "nautical_users",
    "boats_fishing",
    "boats_leisure",
    "boats_sail",
    "products",
    "visible_pollution",
    "notes",
    "lat",
    "lng",
  ];

  const rows = sessions.map((s) => {
    const duration = computeDurationMinutes(s.start_time, s.end_time);
    return [
      s.id ?? "",
      s.date ?? "",
      s.start_time ?? "",
      s.end_time ?? "",
      duration ?? "",
      s.spot ?? "",
      s.city ?? "",
      s.waterman_name ?? "",
      s.swimmers ?? "",
      s.nautical_users ?? "",
      s.boats_fishing ?? "",
      s.boats_leisure ?? "",
      s.boats_sail ?? "",
      (s.products ?? []).join("; "),
      (s.visible_pollution ?? []).join("; "),
      s.notes ?? "",
      s.lat ?? "",
      s.lng ?? "",
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  return [headers.join(","), ...rows].join("\n");
}

export function sessionToMarkdown(
  session: Session,
  issues: Array<{ field: string; type: string; message: string }> = [],
  summaryText?: string
): string {
  const duration = formatDuration(
    computeDurationMinutes(session.start_time, session.end_time)
  );
  const totalBoats =
    (session.boats_fishing ?? 0) +
    (session.boats_leisure ?? 0) +
    (session.boats_sail ?? 0);

  const lines: string[] = [
    `# Rapport de session OceanMind — ${session.spot ?? "Spot non précisé"}`,
    "",
    `- **Date** : ${session.date ?? "Non précisée"}`,
    `- **Ville** : ${session.city ?? "Non précisée"}`,
    `- **Surfeur / Observateur** : ${session.waterman_name ?? "Anonyme"}`,
    `- **Horaires** : ${session.start_time ?? "?"} → ${session.end_time ?? "?"} (${duration})`,
    "",
    "## Fréquentation & Trafic nautique",
    `- **Baigneurs** : ${session.swimmers ?? "Non renseigné"}`,
    `- **Pratiquants nautiques** : ${session.nautical_users ?? "Non renseigné"}`,
    `- **Bateaux** : ${totalBoats} (pêche : ${session.boats_fishing ?? 0}, plaisance : ${session.boats_leisure ?? 0}, voile : ${session.boats_sail ?? 0})`,
    "",
    "## Produits utilisés & Pollution visible",
    `- **Produits** : ${session.products.length ? session.products.map((p) => PRODUCT_LABELS[p] ?? p).join(", ") : "Aucun"}`,
    `- **Pollutions visibles** : ${session.visible_pollution.length ? session.visible_pollution.join(", ") : "Aucune signalée"}`,
  ];

  if (session.notes) {
    lines.push("", "## Notes", session.notes);
  }

  if (summaryText) {
    lines.push("", "## Synthèse structurée", summaryText);
  }

  if (issues.length > 0) {
    lines.push("", "## Points de vigilance détectés par DocAgent");
    for (const issue of issues) {
      lines.push(`- **[${issue.type}] ${issue.field}** : ${issue.message}`);
    }
  }

  return lines.join("\n");
}
