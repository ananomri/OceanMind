"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SURF_SPOTS, SurfSpot } from "@/lib/spots";

interface MarineForecast {
  waveHeight: number | null;
  wavePeriod: number | null;
  waveDirection: number | null;
  windSpeed: number | null;
  windDirection: number | null;
  updatedAt: string | null;
}

function degreesToCompass(deg: number | null): string {
  if (deg === null || Number.isNaN(deg)) return "—";
  const dirs = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return `${dirs[idx]} (${Math.round(deg)}°)`;
}

function buildReadableSummary(forecast: MarineForecast, spotName: string): string {
  const h = forecast.waveHeight;
  const p = forecast.wavePeriod;
  const w = forecast.windSpeed;

  if (h === null && w === null) {
    return `Données météo partielles pour ${spotName}. Vérifie les conditions sur place avant de te mettre à l'eau.`;
  }

  let waveText = "Plan d'eau calme";
  if (h !== null) {
    if (h < 0.5) waveText = "Petites vagues (< 0,5 m), idéal débutants ou longboard";
    else if (h < 1.3) waveText = `Vagues maniables (${h.toFixed(1)} m)`;
    else if (h < 2.2) waveText = `Belle houle solide (${h.toFixed(1)} m)`;
    else waveText = `Forte houle (${h.toFixed(1)} m), réservée aux surfeurs expérimentés`;
  }

  const periodText =
    p !== null ? ` avec une période de ${Math.round(p)} s` : "";

  let windText = "";
  if (w !== null) {
    if (w < 12) windText = ` Vent faible (${Math.round(w)} km/h), plan d'eau propre.`;
    else if (w < 25) windText = ` Vent modéré (${Math.round(w)} km/h).`;
    else windText = ` Vent soutenu (${Math.round(w)} km/h), conditions agitées.`;
  }

  return `${waveText}${periodText} à ${spotName}.${windText}`;
}

export default function HomePage() {
  const [selectedSpotId, setSelectedSpotId] = useState<string>(SURF_SPOTS[0].id);
  const [forecast, setForecast] = useState<MarineForecast | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const selectedSpot: SurfSpot =
    SURF_SPOTS.find((s) => s.id === selectedSpotId) ?? SURF_SPOTS[0];

  function refreshForecast() {
    setLoading(true);
    setError(null);
    setRefreshTick((t) => t + 1);
  }

  function handleSelectSpot(spotId: string) {
    setSelectedSpotId(spotId);
    setLoading(true);
    setError(null);
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const marineUrl = `https://marine-api.open-meteo.com/v1/marine?latitude=${selectedSpot.lat}&longitude=${selectedSpot.lng}&current=wave_height,wave_period,wave_direction&timezone=Europe%2FParis`;
        const windUrl = `https://api.open-meteo.com/v1/forecast?latitude=${selectedSpot.lat}&longitude=${selectedSpot.lng}&current=wind_speed_10m,wind_direction_10m&timezone=Europe%2FParis`;

        const [marineRes, windRes] = await Promise.all([
          fetch(marineUrl),
          fetch(windUrl),
        ]);

        if (!marineRes.ok || !windRes.ok) {
          throw new Error("Service Open-Meteo momentanément indisponible.");
        }

        const [marineJson, windJson] = await Promise.all([
          marineRes.json(),
          windRes.json(),
        ]);

        if (!cancelled) {
          setForecast({
            waveHeight: marineJson?.current?.wave_height ?? null,
            wavePeriod: marineJson?.current?.wave_period ?? null,
            waveDirection: marineJson?.current?.wave_direction ?? null,
            windSpeed: windJson?.current?.wind_speed_10m ?? null,
            windDirection: windJson?.current?.wind_direction_10m ?? null,
            updatedAt: marineJson?.current?.time ?? windJson?.current?.time ?? null,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Impossible de charger les prévisions marines."
          );
          setForecast(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedSpot.lat, selectedSpot.lng, refreshTick]);

  return (
    <div className="space-y-8">
      <section className="ai-surface ai-halo relative overflow-hidden border-cyan-400/30 p-6 sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
          style={{ backgroundImage: "url('/images/ocean-bg.jpg')" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#051322]/90 via-[#071C32]/80 to-[#0A2540]/70"
        />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3.5">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-400/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#67E8F9]">
              OceanMind × DocAgent · Surfrider Foundation Europe
            </span>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#E6F2FA] sm:text-4xl">
              Chaque session compte pour la qualité de l&apos;eau.
            </h1>
            <p className="text-sm leading-relaxed text-[#A5C4DD] sm:text-base">
              Consulte les conditions en direct avant de te mettre à l&apos;eau, puis transforme ton récit en 30 secondes grâce à l&apos;assistant multi-agents DocAgent pour défendre une surveillance des eaux côtières toute l&apos;année en Europe.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
            <Link
              href={`/session/new?spot=${encodeURIComponent(selectedSpot.name)}`}
              className="ai-gradient-btn inline-flex min-h-14 items-center justify-center rounded-2xl px-7 py-3.5 text-center text-base font-bold shadow-md"
            >
              Ouvrir DocAgent Studio
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-cyan-400/30 bg-[#051322]/80 px-6 py-2.5 text-center text-sm font-semibold text-[#E6F2FA] transition-colors hover:border-[#22D3EE]/60 hover:bg-[#0A1F36]"
            >
              Voir le Dashboard Surfrider
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="forecast-heading" className="space-y-4">
        <div className="ai-card flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full sm:max-w-sm">
            <label
              htmlFor="spot-selector"
              className="mb-1.5 block text-sm font-bold text-[#E6E9F5]"
            >
              Choisir un spot côtier
            </label>
            <select
              id="spot-selector"
              value={selectedSpotId}
              onChange={(e) => handleSelectSpot(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-slate-700 bg-[#0B1020] px-3.5 py-2.5 font-medium text-[#E6E9F5]"
            >
              {SURF_SPOTS.map((spot) => (
                <option key={spot.id} value={spot.id}>
                  {spot.name} — {spot.region}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#A6B1D0]">
            <span>
              Commune : <strong className="text-[#E6E9F5]">{selectedSpot.city}</strong>
            </span>
            <span className="font-mono">
              GPS : {selectedSpot.lat.toFixed(2)}, {selectedSpot.lng.toFixed(2)}
            </span>
            <button
              type="button"
              onClick={refreshForecast}
              className="min-h-10 rounded-xl border border-slate-700 bg-[#0B1020] px-3.5 py-1.5 font-semibold text-[#22D3EE] transition-colors hover:border-[#22D3EE]/50 hover:bg-[#1A233D]"
            >
              Actualiser
            </button>
          </div>
        </div>

        <div className="ai-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="forecast-heading" className="font-display text-lg font-bold text-[#E6E9F5]">
              Prévisions marines en direct — {selectedSpot.name}
            </h2>
            <span className="text-xs text-[#A6B1D0]">
              Source : Open-Meteo Marine &amp; Météo
            </span>
          </div>

          {loading ? (
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4" aria-busy="true">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-24 rounded-2xl bg-[#1A233D] motion-safe:animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div
              role="alert"
              className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/45 bg-rose-500/15 p-4 text-sm text-rose-200"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={refreshForecast}
                className="min-h-10 rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-600"
              >
                Réessayer
              </button>
            </div>
          ) : forecast ? (
            <div className="mt-4 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#22D3EE]/30 bg-[#22D3EE]/10 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#67E8F9]">
                    Hauteur des vagues
                  </p>
                  <p className="font-display mt-1.5 text-3xl font-bold text-[#E6E9F5]">
                    {forecast.waveHeight !== null
                      ? `${forecast.waveHeight.toFixed(1)} m`
                      : "—"}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#7C5CFF]/35 bg-[#7C5CFF]/15 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#C4B5FD]">
                    Période de houle
                  </p>
                  <p className="font-display mt-1.5 text-3xl font-bold text-[#E6E9F5]">
                    {forecast.wavePeriod !== null
                      ? `${Math.round(forecast.wavePeriod)} s`
                      : "—"}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-700/80 bg-[#0B1020]/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
                    Direction de houle
                  </p>
                  <p className="font-display mt-1.5 text-2xl font-bold text-[#E6E9F5]">
                    {degreesToCompass(forecast.waveDirection)}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-700/80 bg-[#0B1020]/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#A6B1D0]">
                    Vent (10 m)
                  </p>
                  <p className="font-display mt-1.5 text-2xl font-bold text-[#E6E9F5]">
                    {forecast.windSpeed !== null
                      ? `${Math.round(forecast.windSpeed)} km/h`
                      : "—"}
                  </p>
                  <p className="mt-0.5 text-xs text-[#A6B1D0]">
                    Secteur {degreesToCompass(forecast.windDirection)}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#22D3EE]/30 bg-[#0B1020]/75 p-4 text-sm text-[#E6E9F5]">
                <p className="font-semibold text-[#22D3EE]">Lecture rapide</p>
                <p className="mt-1 leading-relaxed text-[#E6E9F5]">
                  {buildReadableSummary(forecast, selectedSpot.name)}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="ai-card p-5">
          <h3 className="font-display text-base font-bold text-[#E6E9F5]">
            1. Zéro formulaire pénible
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#A6B1D0]">
            Dicte ou écris ta session naturellement. DocAgent structure les données, signale les contradictions et corrige tes fautes.
          </p>
        </div>
        <div className="ai-card p-5">
          <h3 className="font-display text-base font-bold text-[#E6E9F5]">
            2. Suivi 365 jours par an
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#A6B1D0]">
            En Europe, la qualité des eaux n&apos;est contrôlée qu&apos;en été. Les surfeurs vont à l&apos;eau toute l&apos;année et documentent les pollutions hors saison.
          </p>
        </div>
        <div className="ai-card p-5">
          <h3 className="font-display text-base font-bold text-[#E6E9F5]">
            3. Données ouvertes pour Surfrider
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#A6B1D0]">
            Visualisation cartographique, tendances mensuelles et export CSV/Markdown prêts pour les actions de plaidoyer.
          </p>
        </div>
      </section>
    </div>
  );
}
