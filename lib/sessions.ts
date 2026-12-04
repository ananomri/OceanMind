import seedData from "@/data/seed-sessions.json";
import { Session, SessionSchema } from "@/lib/schema";
import { findSpotInfo } from "@/lib/spots";
import { getSupabaseClient } from "@/lib/supabase";
import { StoredSession } from "@/lib/session-utils";

const globalForSessions = globalThis as typeof globalThis & {
  __oceanmindMemorySessions?: StoredSession[];
  __oceanmindSeedVersion?: string;
};

function getMemoryStore(): StoredSession[] {
  const seedList = seedData as StoredSession[];
  const seedVersion = seedList.map((s) => `${s.id}:${s.waterman_name ?? ""}`).join("|");

  if (!globalForSessions.__oceanmindMemorySessions) {
    globalForSessions.__oceanmindMemorySessions = seedList.map((item) => ({ ...item }));
    globalForSessions.__oceanmindSeedVersion = seedVersion;
  } else if (globalForSessions.__oceanmindSeedVersion !== seedVersion) {
    const seedIds = new Set(seedList.map((s) => s.id));
    const userSessions = globalForSessions.__oceanmindMemorySessions.filter(
      (s) => !seedIds.has(s.id)
    );
    globalForSessions.__oceanmindMemorySessions = [
      ...userSessions,
      ...seedList.map((item) => ({ ...item })),
    ];
    globalForSessions.__oceanmindSeedVersion = seedVersion;
  }

  return globalForSessions.__oceanmindMemorySessions;
}

export interface SaveSessionInput extends Session {
  lat?: number | null;
  lng?: number | null;
}

export interface ListSessionsResult {
  sessions: StoredSession[];
  source: "supabase" | "memory";
}

export interface SaveSessionResult {
  session: StoredSession;
  source: "supabase" | "memory";
}

/**
 * Lists all sessions ordered by date descending (Supabase first, local seed fallback).
 */
export async function listSessions(): Promise<ListSessionsResult> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("sessions")
        .select("*")
        .order("date", { ascending: false })
        .order("created_at", { ascending: false });

      if (!error && Array.isArray(data)) {
        const normalized = data.map((row) => ({
          id: String(row.id),
          created_at: String(row.created_at ?? new Date().toISOString()),
          city: row.city ?? null,
          spot: row.spot ?? null,
          waterman_name: row.waterman_name ?? null,
          date: row.date ?? null,
          start_time: row.start_time ?? null,
          end_time: row.end_time ?? null,
          swimmers: row.swimmers ?? null,
          nautical_users: row.nautical_users ?? null,
          boats_fishing: row.boats_fishing ?? null,
          boats_leisure: row.boats_leisure ?? null,
          boats_sail: row.boats_sail ?? null,
          products: Array.isArray(row.products) ? row.products : [],
          visible_pollution: Array.isArray(row.visible_pollution)
            ? row.visible_pollution
            : [],
          notes: row.notes ?? null,
          lat: row.lat ?? null,
          lng: row.lng ?? null,
        })) as StoredSession[];

        return { sessions: normalized, source: "supabase" };
      }
      console.warn("Supabase select failed, falling back to memory seed:", error?.message);
    } catch (err) {
      console.warn("Supabase error, falling back to memory seed:", err);
    }
  }

  const memory = [...getMemoryStore()].sort((a, b) => {
    const dateCmp = (b.date ?? "").localeCompare(a.date ?? "");
    if (dateCmp !== 0) return dateCmp;
    return b.created_at.localeCompare(a.created_at);
  });
  return { sessions: memory, source: "memory" };
}

/**
 * Validates and saves a surf session (Supabase first, local in-memory fallback).
 */
export async function saveSession(
  input: SaveSessionInput
): Promise<SaveSessionResult> {
  const parsed = SessionSchema.parse(input);
  const spotMatch = findSpotInfo(parsed.spot, parsed.city);

  const recordToSave = {
    ...parsed,
    city: parsed.city || spotMatch?.city || null,
    lat: input.lat ?? spotMatch?.lat ?? null,
    lng: input.lng ?? spotMatch?.lng ?? null,
  };

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("sessions")
        .insert(recordToSave)
        .select("*")
        .single();

      if (!error && data) {
        return {
          session: data as StoredSession,
          source: "supabase",
        };
      }
      console.warn("Supabase insert failed, falling back to memory store:", error?.message);
    } catch (err) {
      console.warn("Supabase insert exception, falling back to memory store:", err);
    }
  }

  const stored: StoredSession = {
    ...recordToSave,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };

  getMemoryStore().unshift(stored);
  return { session: stored, source: "memory" };
}
