"use client";

import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import { StoredSession } from "@/lib/session-utils";
import { findSpotInfo } from "@/lib/spots";

interface SpotsMapProps {
  sessions: StoredSession[];
}

interface SpotSummary {
  key: string;
  name: string;
  lat: number;
  lng: number;
  sessionCount: number;
  pollutionReports: number;
  pollutionTypes: string[];
}

function aggregateBySpot(sessions: StoredSession[]): SpotSummary[] {
  const map = new Map<string, SpotSummary>();

  for (const s of sessions) {
    const spotMatch = findSpotInfo(s.spot, s.city);
    const lat = s.lat ?? spotMatch?.lat ?? null;
    const lng = s.lng ?? spotMatch?.lng ?? null;
    if (lat === null || lng === null) continue;

    const name = s.spot || spotMatch?.name || s.city || "Spot inconnu";
    const key = `${name.toLowerCase()}-${lat.toFixed(2)}-${lng.toFixed(2)}`;

    const existing = map.get(key) ?? {
      key,
      name,
      lat,
      lng,
      sessionCount: 0,
      pollutionReports: 0,
      pollutionTypes: [],
    };

    existing.sessionCount += 1;
    if (s.visible_pollution.length > 0) {
      existing.pollutionReports += 1;
      for (const p of s.visible_pollution) {
        if (!existing.pollutionTypes.includes(p)) {
          existing.pollutionTypes.push(p);
        }
      }
    }

    map.set(key, existing);
  }

  return Array.from(map.values());
}

export default function SpotsMap({ sessions }: SpotsMapProps) {
  const spots = aggregateBySpot(sessions);

  return (
    <div className="ai-card relative z-0 overflow-hidden">
      <div className="h-[360px] w-full sm:h-[420px]">
        <MapContainer
          center={[46.2, -1.2]}
          zoom={5}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {spots.map((spot) => {
            const hasPollution = spot.pollutionReports > 0;
            const radius = Math.min(20, 8 + spot.sessionCount * 2);
            return (
              <CircleMarker
                key={spot.key}
                center={[spot.lat, spot.lng]}
                radius={radius}
                pathOptions={{
                  color: hasPollution ? "#fb7185" : "#22d3ee",
                  fillColor: hasPollution ? "#f43f5e" : "#22d3ee",
                  fillOpacity: 0.78,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="space-y-1 text-xs text-[#E6E9F5]">
                    <p className="text-sm font-bold text-[#E6E9F5]">{spot.name}</p>
                    <p>
                      <strong>{spot.sessionCount}</strong> session
                      {spot.sessionCount > 1 ? "s" : ""} enregistrée
                      {spot.sessionCount > 1 ? "s" : ""}
                    </p>
                    <p>
                      <strong>{spot.pollutionReports}</strong> signalement
                      {spot.pollutionReports > 1 ? "s" : ""} de pollution
                    </p>
                    {spot.pollutionTypes.length > 0 && (
                      <p className="text-rose-300">
                        Observé : {spot.pollutionTypes.join(", ")}
                      </p>
                    )}
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>
      <div className="flex flex-wrap items-center gap-4 border-t border-slate-800 bg-[#0B1020]/90 px-4 py-2.5 text-xs text-[#A6B1D0]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full border border-rose-400 bg-rose-500" aria-hidden="true" />
          Spot avec signalement(s) de pollution
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full border border-cyan-300 bg-[#22D3EE]" aria-hidden="true" />
          Aucune pollution signalée
        </span>
      </div>
    </div>
  );
}
