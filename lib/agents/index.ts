import { z } from "zod";
import { callJson } from "@/lib/gemini";
import {
  CorrectSchema,
  PRODUCTS,
  Session,
  SessionSchema,
  VerifySchema,
} from "@/lib/schema";

/**
 * Light RAG context: Surfrider Foundation Europe field glossary injected into agent prompts
 * so extraction and verification align with coastal water-monitoring standards.
 */
const SURFRIDER_GLOSSARY = `
Référentiel Surfrider Foundation Europe (suivi citoyen de la qualité des eaux littorales) :
- spot : nom de la plage ou du spot de surf (ex: Hossegor, Biarritz, La Torche, Lacanau, Anglet, Les Sables-d'Olonne, Étretat, Sète).
- city : commune associée au spot si connue ou déductible sans ambiguïté (ex: Soorts-Hossegor pour Hossegor, Plomeur pour La Torche).
- waterman_name : prénom/pseudo de l'observateur s'il se présente.
- date : date exacte au format YYYY-MM-DD (résoudre les dates relatives par rapport à la date du jour).
- start_time / end_time : heures de début et de fin au format 24h HH:MM (ex: "5pm" -> "17:00", "9h30" -> "09:30").
- swimmers : nombre approximatif de baigneurs / personnes dans l'eau (si le texte parle de "people in the water" ou "monde à l'eau" sans distinguer baigneurs/surfeurs, renseigner swimmers).
- nautical_users : nombre approximatif de pratiquants nautiques (surfeurs, bodyboarders, paddles, kitesurfeurs, kayaks) s'ils sont mentionnés distinctement.
- boats_fishing / boats_leisure / boats_sail : nombre de bateaux de pêche, de plaisance à moteur, et voiliers (null si non mentionné).
- products : liste stricte parmi [${PRODUCTS.join(", ")}] :
  * sunscreen (crème solaire)
  * perfume_deodorant (parfum, déodorant)
  * moisturizer (crème hydratante, baume)
  * makeup (maquillage)
  * fuel (carburant, essence, diesel, huile moteur)
  * cigarette (cigarette, tabac, mégots utilisés)
  * fertilizer_pesticide (engrais, pesticide)
  * paint (peinture, antifouling, vernis)
  * other (autre produit chimique ou cosmétique)
- visible_pollution : liste courte de pollutions visibles observées (ex: "bouteille plastique", "mégots", "microplastiques", "irisation hydrocarbure", "eaux troubles", "mousse suspecte", "filet de pêche", "lingettes").
- notes : observations complémentaires utiles (houle, vent, marée, pluie récente, remarques qualité de l'eau).
`.trim();

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Agent 1 — Analyzer: turns free-text surf session logs into structured Session JSON.
 */
export async function analyze(text: string): Promise<Session> {
  const today = getTodayIso();
  const system = `Tu es l'agent Analyseur d'OceanMind pour Surfrider Foundation Europe.
Date actuelle de référence : ${today}.

${SURFRIDER_GLOSSARY}

Règles d'extraction :
1. Retourne UNIQUEMENT un objet JSON strict conforme au schéma Session :
   {
     "city": string | null,
     "spot": string | null,
     "waterman_name": string | null,
     "date": "YYYY-MM-DD" | null,
     "start_time": "HH:MM" | null,
     "end_time": "HH:MM" | null,
     "swimmers": integer | null,
     "nautical_users": integer | null,
     "boats_fishing": integer | null,
     "boats_leisure": integer | null,
     "boats_sail": integer | null,
     "products": string[],
     "visible_pollution": string[],
     "notes": string | null
   }
2. Résous les dates relatives ("yesterday", "hier", "aujourd'hui", "today") par rapport à ${today}.
3. Convertis toutes les heures au format 24h "HH:MM" (ex: "5pm" -> "17:00", "4pm" -> "16:00"). Ne corrige PAS une inversion horaire : extrais fidèlement les heures mentionnées pour que le Vérificateur puisse détecter l'anomalie.
4. "products" ne doit contenir QUE des valeurs de la liste autorisée [${PRODUCTS.join(", ")}].
5. "visible_pollution" doit contenir de courts libellés pour chaque déchet ou pollution mentionné (même si l'auteur dit aussi que l'eau semblait propre).`;

  return callJson(system, `Texte de session à analyser :\n"""\n${text}\n"""`, SessionSchema);
}

/**
 * Agent 2 — Verifier: checks extracted session + original text for missing info,
 * contradictions, and invalid values.
 */
export async function verify(
  text: string,
  session: Session
): Promise<z.infer<typeof VerifySchema>> {
  const system = `Tu es l'agent Vérificateur d'OceanMind pour Surfrider Foundation Europe.

${SURFRIDER_GLOSSARY}

Ta mission : détecter les problèmes dans la fiche extraite par rapport au texte d'origine et aux standards Surfrider.
Retourne UNIQUEMENT un objet JSON :
{
  "issues": [
    {
      "field": "<nom exact du champ SessionSchema, ex: spot, date, start_time, end_time, swimmers, products, visible_pollution, notes>",
      "type": "missing" | "contradiction" | "invalid",
      "message": "<explication claire et concise en français>"
    }
  ]
}

Vérifie systématiquement :
1. "missing" : champs essentiels manquants (spot, date, start_time, end_time, fréquentation ou info pollution/produits si totalement absente).
2. "contradiction" : contradictions internes dans le texte ou entre texte et données (ex : dire que l'eau est propre / "water was clean" alors qu'une pollution visible comme une bouteille plastique est signalée ; dire qu'il n'y avait personne alors que swimmers > 0).
3. "invalid" : valeurs incohérentes ou invalides (ex : heure de fin <= heure de début, effectifs négatifs, date future incohérente).`;

  const user = `Texte d'origine :\n"""\n${text}\n"""\n\nFiche structurée extraite :\n${JSON.stringify(session, null, 2)}`;
  return callJson(system, user, VerifySchema);
}

/**
 * Agent 3 — Corrector: improves spelling, grammar, and clarity while listing every change.
 */
export async function correct(
  text: string
): Promise<z.infer<typeof CorrectSchema>> {
  const system = `Tu es l'agent Correcteur d'OceanMind.
Ta mission : corriger les fautes d'orthographe, de frappe, de grammaire et de ponctuation du récit de session SANS changer sa langue d'origine ni inventer de faits.

Retourne UNIQUEMENT un objet JSON :
{
  "corrected_text": "<texte intégral corrigé>",
  "changes": [
    {
      "before": "<fragment exact tel qu'il apparaît dans le texte original>",
      "after": "<fragment corrigé>",
      "reason": "<courte explication en français, ex: Correction orthographique>"
    }
  ]
}

Règles importantes :
- Chaque "before" doit correspondre à une sous-chaîne exacte du texte d'origine (ex: "peple" -> "people").
- Garde des changements atomiques et précis afin que l'utilisateur puisse accepter ou refuser chaque modification séparément.
- Si le texte est déjà parfait, retourne changes: [].`;

  return callJson(system, `Texte à corriger :\n"""\n${text}\n"""`, CorrectSchema);
}

export const ChatReplySchema = z.object({
  reply: z.string(),
  updated_text: z.string().nullable().optional(),
});

export type ChatReply = z.infer<typeof ChatReplySchema>;

/**
 * Assistant chat for DocAgent: answers questions about missing/contradictory fields,
 * summarizes, shortens, or translates the text while preserving the user's request language.
 */
export async function chatWithDocAgent(params: {
  text: string;
  session: Session;
  issues: Array<{ field: string; type: string; message: string }>;
  message: string;
}): Promise<ChatReply> {
  const system = `Tu es DocAgent, l'assistant conversationnel d'OceanMind (Surfrider Foundation Europe).
Tu aides les surfeurs à compléter, clarifier, résumer ou traduire leur compte-rendu de session.

Règles :
1. Réponds TOUJOURS dans la même langue que le message de l'utilisateur (ex: français si le message est en français, anglais si le message est en anglais).
2. Si l'utilisateur demande de modifier, raccourcir, reformuler, corriger ou traduire le texte de la session, fournis le nouveau texte dans "updated_text". Sinon, mets "updated_text" à null.
3. Appuie-toi uniquement sur le texte, la fiche JSON et les anomalies fournies. N'invente pas de données absentes.
4. Retourne UNIQUEMENT un JSON valide : { "reply": string, "updated_text": string | null }.`;

  const user = `Texte actuel de la session :
"""
${params.text}
"""

Fiche structurée actuelle :
${JSON.stringify(params.session, null, 2)}

Anomalies détectées :
${JSON.stringify(params.issues, null, 2)}

Message de l'utilisateur :
"${params.message}"`;

  return callJson(system, user, ChatReplySchema);
}
