import { GoogleGenerativeAI } from "@google/generative-ai";
import { ZodSchema } from "zod";

export type GeminiErrorCode =
  | "MISSING_API_KEY"
  | "RATE_LIMIT"
  | "INVALID_RESPONSE"
  | "API_ERROR";

export class GeminiError extends Error {
  code: GeminiErrorCode;
  status: number;

  constructor(code: GeminiErrorCode, message: string, status = 500) {
    super(message);
    this.name = "GeminiError";
    this.code = code;
    this.status = status;
  }
}

function getClient(): GoogleGenerativeAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiError(
      "MISSING_API_KEY",
      "Clé API Gemini manquante (GEMINI_API_KEY). Ajoutez-la dans .env.local pour activer DocAgent.",
      503
    );
  }
  return new GoogleGenerativeAI(apiKey);
}

function isRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("resource_exhausted") ||
    msg.includes("quota") ||
    msg.includes("rate limit") ||
    msg.includes("too many requests")
  );
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  }
  return trimmed;
}

const DEFAULT_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
const FALLBACK_MODEL = "gemini-3.1-flash-lite";

function isModelNotFoundError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return msg.includes("404") || msg.includes("no longer available") || msg.includes("not found");
}

/**
 * Calls Gemini expecting JSON output matching the provided Zod schema.
 * Retries once if JSON parsing or Zod validation fails, falls back if a model ID is 404,
 * and maps rate limits cleanly.
 */
export async function callJson<T>(
  system: string,
  user: string,
  schema: ZodSchema<T>
): Promise<T> {
  const genAI = getClient();
  let activeModel = DEFAULT_MODEL;
  let lastParseError: unknown = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    const model = genAI.getGenerativeModel({
      model: activeModel,
      systemInstruction: system,
      generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
    });

    const prompt =
      attempt === 0
        ? user
        : `${user}\n\nIMPORTANT: Your previous response was not valid JSON matching the required schema. Return ONLY strict valid JSON matching every field and type.`;

    try {
      const res = await model.generateContent(prompt);
      const raw = stripJsonFences(res.response.text());
      return schema.parse(JSON.parse(raw));
    } catch (err) {
      if (isRateLimitError(err)) {
        throw new GeminiError(
          "RATE_LIMIT",
          "Limite de requêtes Gemini atteinte (offre gratuite). Patientez quelques secondes puis réessayez.",
          429
        );
      }

      if (isModelNotFoundError(err) && activeModel !== FALLBACK_MODEL && attempt === 0) {
        activeModel = FALLBACK_MODEL;
        continue;
      }

      const isParseOrValidation =
        err instanceof SyntaxError ||
        (err instanceof Error && err.name === "ZodError");

      if (isParseOrValidation && attempt === 0) {
        lastParseError = err;
        continue;
      }

      if (isParseOrValidation) {
        lastParseError = err;
        break;
      }

      throw new GeminiError(
        "API_ERROR",
        err instanceof Error
          ? `Erreur lors de l'appel à Gemini : ${err.message}`
          : "Erreur inattendue lors de l'appel à Gemini.",
        502
      );
    }
  }

  console.error("Gemini JSON/Zod validation failed after retry:", lastParseError);
  throw new GeminiError(
    "INVALID_RESPONSE",
    "La réponse de l'IA n'était pas au format attendu après une nouvelle tentative. Réessayez.",
    502
  );
}
