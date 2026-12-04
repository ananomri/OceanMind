"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  computeDurationMinutes,
  PRODUCT_LABELS,
  ProductKey,
  StoredSession,
} from "@/lib/session-utils";

interface DashboardChartsProps {
  sessions: StoredSession[];
}

function buildMonthlyHours(sessions: StoredSession[]) {
  const byMonth = new Map<string, number>();

  for (const s of sessions) {
    if (!s.date || !/^\d{4}-\d{2}/.test(s.date)) continue;
    const month = s.date.slice(0, 7);
    const mins = computeDurationMinutes(s.start_time, s.end_time) ?? 0;
    byMonth.set(month, (byMonth.get(month) ?? 0) + mins / 60);
  }

  return Array.from(byMonth.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, hours]) => ({
      month,
      hours: Number(hours.toFixed(1)),
    }));
}

function buildPollutionCounts(sessions: StoredSession[]) {
  const counts = new Map<string, number>();
  for (const s of sessions) {
    for (const raw of s.visible_pollution) {
      const label = raw.trim().toLowerCase();
      if (!label) continue;
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}

function buildProductCounts(sessions: StoredSession[]) {
  const counts = new Map<string, number>();
  for (const s of sessions) {
    for (const product of s.products) {
      const label = PRODUCT_LABELS[product as ProductKey] ?? product;
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([product, count]) => ({ product, count }))
    .sort((a, b) => b.count - a.count);
}

export function DashboardCharts({ sessions }: DashboardChartsProps) {
  const monthlyData = buildMonthlyHours(sessions);
  const pollutionData = buildPollutionCounts(sessions);
  const productData = buildProductCounts(sessions);

  const tooltipStyle = {
    backgroundColor: "#0B1020",
    borderColor: "rgba(148, 163, 184, 0.32)",
    borderRadius: "0.75rem",
    color: "#E6E9F5",
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section className="ai-card p-5 lg:col-span-2">
        <h2 className="font-display text-base font-bold text-[#E6E9F5]">
          Heures passées à l&apos;eau par mois (suivi annuel)
        </h2>
        <p className="mt-0.5 text-xs text-[#A6B1D0]">
          Démontre la fréquentation du littoral hors saison estivale (automne / hiver inclus).
        </p>
        {monthlyData.length === 0 ? (
          <p className="mt-6 text-sm text-[#A6B1D0]">Aucune donnée horaire disponible.</p>
        ) : (
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#26314E" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#A6B1D0" }} />
                <YAxis tick={{ fontSize: 12, fill: "#A6B1D0" }} unit=" h" />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [`${value} h`, "Heures à l'eau"]}
                />
                <Bar dataKey="hours" fill="#22D3EE" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="ai-card p-5">
        <h2 className="font-display text-base font-bold text-[#E6E9F5]">
          Signalements de pollution par type
        </h2>
        <p className="mt-0.5 text-xs text-[#A6B1D0]">
          Principales pollutions visibles remontées par les pratiquants.
        </p>
        {pollutionData.length === 0 ? (
          <p className="mt-6 text-sm text-[#A6B1D0]">Aucune pollution signalée.</p>
        ) : (
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={pollutionData}
                layout="vertical"
                margin={{ top: 8, right: 20, left: 20, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#26314E" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#A6B1D0" }} />
                <YAxis
                  type="category"
                  dataKey="type"
                  width={130}
                  tick={{ fontSize: 11, fill: "#E6E9F5" }}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [value, "Signalements"]}
                />
                <Bar dataKey="count" fill="#F43F5E" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <section className="ai-card p-5">
        <h2 className="font-display text-base font-bold text-[#E6E9F5]">
          Produits les plus utilisés avant session
        </h2>
        <p className="mt-0.5 text-xs text-[#A6B1D0]">
          Apports potentiels de contaminants chimiques dans les eaux de baignade.
        </p>
        {productData.length === 0 ? (
          <p className="mt-6 text-sm text-[#A6B1D0]">Aucun produit déclaré.</p>
        ) : (
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={productData}
                layout="vertical"
                margin={{ top: 8, right: 20, left: 20, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#26314E" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#A6B1D0" }} />
                <YAxis
                  type="category"
                  dataKey="product"
                  width={130}
                  tick={{ fontSize: 11, fill: "#E6E9F5" }}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [value, "Sessions"]}
                />
                <Bar dataKey="count" fill="#7C5CFF" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
