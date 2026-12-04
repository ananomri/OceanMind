"use client";

import { useState } from "react";
import { PRODUCTS, Session } from "@/lib/schema";
import { PRODUCT_LABELS, ProductKey } from "@/lib/session-utils";
import { SURF_SPOTS, findSpotInfo } from "@/lib/spots";

export interface SessionIssue {
  field: string;
  type: "missing" | "contradiction" | "invalid";
  message: string;
}

interface SessionFormProps {
  session: Session;
  onChange: (updated: Session) => void;
  issues: SessionIssue[];
  validationErrorField?: "spot" | "date" | null;
}

const POLLUTION_SUGGESTIONS = [
  "bouteille plastique",
  "mégots",
  "microplastiques",
  "emballage plastique",
  "irisation hydrocarbure",
  "eaux troubles",
  "mousse suspecte",
  "filet de pêche",
];

export function SessionForm({
  session,
  onChange,
  issues,
  validationErrorField,
}: SessionFormProps) {
  const [pollutionInput, setPollutionInput] = useState("");

  const issuesByField = (field: string) =>
    issues.filter((issue) => issue.field === field);

  const hasIssue = (field: string) =>
    issuesByField(field).length > 0 || validationErrorField === field;

  const fieldRingClass = (field: string) =>
    hasIssue(field)
      ? "border-rose-400 bg-rose-950/35 ring-1 ring-rose-400/50"
      : "border-slate-700 bg-[#0B1020]";

  function updateField<K extends keyof Session>(key: K, value: Session[K]) {
    onChange({ ...session, [key]: value });
  }

  function handleSpotChange(value: string) {
    const spotMatch = findSpotInfo(value, null);
    onChange({
      ...session,
      spot: value || null,
      city: spotMatch ? spotMatch.city : session.city,
    });
  }

  function parseIntOrNull(raw: string): number | null {
    if (raw.trim() === "") return null;
    const n = Number.parseInt(raw, 10);
    return Number.isNaN(n) ? null : Math.max(0, n);
  }

  function toggleProduct(product: ProductKey) {
    const exists = session.products.includes(product);
    const next = exists
      ? session.products.filter((p) => p !== product)
      : [...session.products, product];
    updateField("products", next);
  }

  function addPollutionTag(raw: string) {
    const cleaned = raw.trim();
    if (!cleaned) return;
    if (
      session.visible_pollution.some(
        (item) => item.toLowerCase() === cleaned.toLowerCase()
      )
    ) {
      setPollutionInput("");
      return;
    }
    updateField("visible_pollution", [...session.visible_pollution, cleaned]);
    setPollutionInput("");
  }

  function removePollutionTag(tag: string) {
    updateField(
      "visible_pollution",
      session.visible_pollution.filter((item) => item !== tag)
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="session-spot"
            className="mb-1.5 block text-sm font-semibold text-[#E6E9F5]"
          >
            Spot de surf <span className="text-rose-400" aria-hidden="true">*</span>
          </label>
          <input
            id="session-spot"
            name="spot"
            type="text"
            list="french-surf-spots"
            required
            aria-invalid={hasIssue("spot") || undefined}
            value={session.spot ?? ""}
            onChange={(e) => handleSpotChange(e.target.value)}
            placeholder="Ex : Hossegor, Biarritz, La Torche..."
            className={`min-h-12 w-full rounded-xl border px-3.5 py-2.5 text-[#E6E9F5] placeholder:text-[#8290B5] transition-colors ${fieldRingClass("spot")}`}
          />
          <datalist id="french-surf-spots">
            {SURF_SPOTS.map((s) => (
              <option key={s.id} value={s.name}>
                {s.city} ({s.region})
              </option>
            ))}
          </datalist>
          {issuesByField("spot").map((iss, idx) => (
            <p key={idx} className="mt-1 text-xs font-medium text-rose-300">
              {iss.message}
            </p>
          ))}
        </div>

        <div>
          <label
            htmlFor="session-city"
            className="mb-1.5 block text-sm font-semibold text-[#E6E9F5]"
          >
            Ville / Commune
          </label>
          <input
            id="session-city"
            name="city"
            type="text"
            value={session.city ?? ""}
            onChange={(e) => updateField("city", e.target.value || null)}
            placeholder="Ex : Soorts-Hossegor"
            className={`min-h-12 w-full rounded-xl border px-3.5 py-2.5 text-[#E6E9F5] placeholder:text-[#8290B5] ${fieldRingClass("city")}`}
          />
        </div>

        <div>
          <label
            htmlFor="session-waterman"
            className="mb-1.5 block text-sm font-semibold text-[#E6E9F5]"
          >
            Prénom ou pseudo (optionnel)
          </label>
          <input
            id="session-waterman"
            name="waterman_name"
            type="text"
            autoComplete="name"
            value={session.waterman_name ?? ""}
            onChange={(e) => updateField("waterman_name", e.target.value || null)}
            placeholder="Ex : Salma R."
            className={`min-h-12 w-full rounded-xl border px-3.5 py-2.5 text-[#E6E9F5] placeholder:text-[#8290B5] ${fieldRingClass("waterman_name")}`}
          />
        </div>

        <div>
          <label
            htmlFor="session-date"
            className="mb-1.5 block text-sm font-semibold text-[#E6E9F5]"
          >
            Date de la session <span className="text-rose-400" aria-hidden="true">*</span>
          </label>
          <input
            id="session-date"
            name="date"
            type="date"
            required
            aria-invalid={hasIssue("date") || undefined}
            value={session.date ?? ""}
            onChange={(e) => updateField("date", e.target.value || null)}
            className={`min-h-12 w-full rounded-xl border px-3.5 py-2.5 text-[#E6E9F5] ${fieldRingClass("date")}`}
          />
          {issuesByField("date").map((iss, idx) => (
            <p key={idx} className="mt-1 text-xs font-medium text-rose-300">
              {iss.message}
            </p>
          ))}
        </div>

        <div>
          <label
            htmlFor="session-start"
            className="mb-1.5 block text-sm font-semibold text-[#E6E9F5]"
          >
            Heure de début
          </label>
          <input
            id="session-start"
            name="start_time"
            type="time"
            aria-invalid={hasIssue("start_time") || undefined}
            value={session.start_time ?? ""}
            onChange={(e) => updateField("start_time", e.target.value || null)}
            className={`min-h-12 w-full rounded-xl border px-3.5 py-2.5 text-[#E6E9F5] ${fieldRingClass("start_time")}`}
          />
          {issuesByField("start_time").map((iss, idx) => (
            <p key={idx} className="mt-1 text-xs font-medium text-rose-300">
              {iss.message}
            </p>
          ))}
        </div>

        <div>
          <label
            htmlFor="session-end"
            className="mb-1.5 block text-sm font-semibold text-[#E6E9F5]"
          >
            Heure de fin
          </label>
          <input
            id="session-end"
            name="end_time"
            type="time"
            aria-invalid={hasIssue("end_time") || undefined}
            value={session.end_time ?? ""}
            onChange={(e) => updateField("end_time", e.target.value || null)}
            className={`min-h-12 w-full rounded-xl border px-3.5 py-2.5 text-[#E6E9F5] ${fieldRingClass("end_time")}`}
          />
          {issuesByField("end_time").map((iss, idx) => (
            <p key={idx} className="mt-1 text-xs font-medium text-rose-300">
              {iss.message}
            </p>
          ))}
        </div>
      </div>

      <fieldset className="rounded-2xl border border-slate-800 bg-[#0B1020]/60 p-4">
        <legend className="px-2 text-sm font-semibold text-[#E6E9F5]">
          Fréquentation &amp; Trafic nautique observés
        </legend>
        <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div>
            <label htmlFor="session-swimmers" className="mb-1 block text-xs font-medium text-[#A6B1D0]">
              Baigneurs
            </label>
            <input
              id="session-swimmers"
              name="swimmers"
              type="number"
              min={0}
              inputMode="numeric"
              value={session.swimmers ?? ""}
              onChange={(e) => updateField("swimmers", parseIntOrNull(e.target.value))}
              className={`min-h-12 w-full rounded-xl border px-3 py-2 text-[#E6E9F5] ${fieldRingClass("swimmers")}`}
            />
          </div>
          <div>
            <label htmlFor="session-nautical" className="mb-1 block text-xs font-medium text-[#A6B1D0]">
              Pratiquants nautiques
            </label>
            <input
              id="session-nautical"
              name="nautical_users"
              type="number"
              min={0}
              inputMode="numeric"
              value={session.nautical_users ?? ""}
              onChange={(e) => updateField("nautical_users", parseIntOrNull(e.target.value))}
              className={`min-h-12 w-full rounded-xl border px-3 py-2 text-[#E6E9F5] ${fieldRingClass("nautical_users")}`}
            />
          </div>
          <div>
            <label htmlFor="session-boats-fishing" className="mb-1 block text-xs font-medium text-[#A6B1D0]">
              Bateaux pêche
            </label>
            <input
              id="session-boats-fishing"
              name="boats_fishing"
              type="number"
              min={0}
              inputMode="numeric"
              value={session.boats_fishing ?? ""}
              onChange={(e) => updateField("boats_fishing", parseIntOrNull(e.target.value))}
              className={`min-h-12 w-full rounded-xl border px-3 py-2 text-[#E6E9F5] ${fieldRingClass("boats_fishing")}`}
            />
          </div>
          <div>
            <label htmlFor="session-boats-leisure" className="mb-1 block text-xs font-medium text-[#A6B1D0]">
              Plaisance moteur
            </label>
            <input
              id="session-boats-leisure"
              name="boats_leisure"
              type="number"
              min={0}
              inputMode="numeric"
              value={session.boats_leisure ?? ""}
              onChange={(e) => updateField("boats_leisure", parseIntOrNull(e.target.value))}
              className={`min-h-12 w-full rounded-xl border px-3 py-2 text-[#E6E9F5] ${fieldRingClass("boats_leisure")}`}
            />
          </div>
          <div>
            <label htmlFor="session-boats-sail" className="mb-1 block text-xs font-medium text-[#A6B1D0]">
              Voiliers
            </label>
            <input
              id="session-boats-sail"
              name="boats_sail"
              type="number"
              min={0}
              inputMode="numeric"
              value={session.boats_sail ?? ""}
              onChange={(e) => updateField("boats_sail", parseIntOrNull(e.target.value))}
              className={`min-h-12 w-full rounded-xl border px-3 py-2 text-[#E6E9F5] ${fieldRingClass("boats_sail")}`}
            />
          </div>
        </div>
      </fieldset>

      <fieldset
        className={`rounded-2xl border p-4 ${
          hasIssue("products")
            ? "border-rose-400 bg-rose-950/20"
            : "border-slate-800 bg-[#0B1020]/60"
        }`}
      >
        <legend className="px-2 text-sm font-semibold text-[#E6E9F5]">
          Produits utilisés avant ou pendant la session
        </legend>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {PRODUCTS.map((product) => {
            const checked = session.products.includes(product);
            const inputId = `product-${product}`;
            return (
              <label
                key={product}
                htmlFor={inputId}
                className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-sm transition-colors ${
                  checked
                    ? "border-[#22D3EE]/60 bg-[#22D3EE]/15 font-medium text-[#E6E9F5]"
                    : "border-slate-700/80 bg-[#141B2F] text-[#A6B1D0] hover:border-slate-600 hover:text-[#E6E9F5]"
                }`}
              >
                <input
                  id={inputId}
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleProduct(product)}
                  className="h-4 w-4 accent-[#22D3EE]"
                />
                <span>{PRODUCT_LABELS[product]}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div
        className={`rounded-2xl border p-4 ${
          hasIssue("visible_pollution")
            ? "border-rose-400 bg-rose-950/20"
            : "border-slate-800 bg-[#0B1020]/60"
        }`}
      >
        <label
          htmlFor="pollution-input"
          className="mb-1.5 block text-sm font-semibold text-[#E6E9F5]"
        >
          Pollutions visibles observées
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            id="pollution-input"
            type="text"
            value={pollutionInput}
            onChange={(e) => setPollutionInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                addPollutionTag(pollutionInput);
              }
            }}
            placeholder="Ajouter une pollution (ex : bouteille plastique)..."
            className="min-h-12 flex-1 rounded-xl border border-slate-700 bg-[#0B1020] px-3.5 py-2 text-[#E6E9F5] placeholder:text-[#8290B5]"
          />
          <button
            type="button"
            onClick={() => addPollutionTag(pollutionInput)}
            className="min-h-12 rounded-xl border border-[#7C5CFF]/50 bg-[#7C5CFF]/20 px-4 py-2 text-sm font-semibold text-[#E6E9F5] transition-colors hover:bg-[#7C5CFF]/35"
          >
            Ajouter
          </button>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {POLLUTION_SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => addPollutionTag(suggestion)}
              className="rounded-full border border-slate-700 bg-[#141B2F] px-3 py-1 text-xs font-medium text-[#A6B1D0] transition-colors hover:border-[#22D3EE]/50 hover:text-[#22D3EE]"
            >
              + {suggestion}
            </button>
          ))}
        </div>

        {session.visible_pollution.length > 0 ? (
          <ul className="mt-3 flex flex-wrap gap-2" aria-label="Pollutions ajoutées">
            {session.visible_pollution.map((item) => (
              <li
                key={item}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-200"
              >
                <span>{item}</span>
                <button
                  type="button"
                  aria-label={`Retirer ${item}`}
                  onClick={() => removePollutionTag(item)}
                  className="ml-0.5 rounded-full px-1 text-rose-200 hover:bg-rose-500/30"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2.5 text-xs text-[#A6B1D0]">
            Aucune pollution signalée pour le moment.
          </p>
        )}
        {issuesByField("visible_pollution").map((iss, idx) => (
          <p key={idx} className="mt-2 text-xs font-medium text-rose-300">
            {iss.message}
          </p>
        ))}
      </div>

      <div>
        <label
          htmlFor="session-notes"
          className="mb-1.5 block text-sm font-semibold text-[#E6E9F5]"
        >
          Notes complémentaires
        </label>
        <textarea
          id="session-notes"
          name="notes"
          rows={3}
          value={session.notes ?? ""}
          onChange={(e) => updateField("notes", e.target.value || null)}
          placeholder="Conditions de houle, météo, pluie récente, remarques qualité de l'eau..."
          className={`w-full rounded-xl border px-3.5 py-2.5 text-[#E6E9F5] placeholder:text-[#8290B5] ${fieldRingClass("notes")}`}
        />
      </div>
    </div>
  );
}
