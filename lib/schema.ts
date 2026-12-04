import { z } from "zod";

export const PRODUCTS = [
  "sunscreen", "perfume_deodorant", "moisturizer", "makeup",
  "fuel", "cigarette", "fertilizer_pesticide", "paint", "other",
] as const;

export const SessionSchema = z.object({
  city: z.string().nullable(),
  spot: z.string().nullable(),
  waterman_name: z.string().nullable(),
  date: z.string().nullable(),        // YYYY-MM-DD
  start_time: z.string().nullable(),  // HH:MM
  end_time: z.string().nullable(),    // HH:MM
  swimmers: z.number().int().nullable(),
  nautical_users: z.number().int().nullable(),
  boats_fishing: z.number().int().nullable(),
  boats_leisure: z.number().int().nullable(),
  boats_sail: z.number().int().nullable(),
  products: z.array(z.enum(PRODUCTS)),
  visible_pollution: z.array(z.string()),
  notes: z.string().nullable(),
});
export type Session = z.infer<typeof SessionSchema>;

export const IssueSchema = z.object({
  field: z.string(),
  type: z.enum(["missing", "contradiction", "invalid"]),
  message: z.string(),
});

export const VerifySchema = z.object({ issues: z.array(IssueSchema) });

export const CorrectSchema = z.object({
  corrected_text: z.string(),
  changes: z.array(z.object({
    before: z.string(),
    after: z.string(),
    reason: z.string(),
  })),
});