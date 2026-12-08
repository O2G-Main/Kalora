"use client";

import { useState } from "react";
import { AlertTriangle, Bolt, Zap } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PowerFeederPhase, PowerHistoryPoint, SupplyMode } from "@/types/kalora";

interface PowerMetricsChartProps {
  phases: PowerFeederPhase[];
  history: PowerHistoryPoint[];
  supplyMode: SupplyMode;
  onSupplyModeChange: (mode: SupplyMode) => void;
  totalPowerKw: number;
  avgPowerFactor: number;
  cycleEnergyKwh: number;
  demo: boolean;
}

export function PowerMetricsChart({
  phases,
  history,
  supplyMode,
  onSupplyModeChange,
  totalPowerKw,
  avgPowerFactor,
  cycleEnergyKwh,
  demo,
}: PowerMetricsChartProps) {
  const [chartType, setChartType] = useState<"bar" | "line">("bar");
  const hasLowPf = demo && phases.some((p) => p.powerFactor < 0.85);

  return (
    <section className="panel flex flex-col gap-4" aria-labelledby="p0-power-title">
      <div className="section-head flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-[var(--accent)]" />
            <h2 id="p0-power-title">Metering Daya &amp; PowerFeeder L1–L3</h2>
          </div>
          <p>
            {supplyMode === "3-PHASE-380V"
              ? "Industrial DIN-Rail Modbus RS485 + Split-Core CT 100A (380V)"
              : "Lab 1-Fasa PZEM-004T v3.0 (≤260V AC)"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-[var(--line)] bg-[var(--surface-soft)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => onSupplyModeChange("3-PHASE-380V")}
              className={`rounded-full px-2.5 py-1 font-medium transition ${
                supplyMode === "3-PHASE-380V"
                  ? "bg-[var(--surface-solid)] text-[var(--foreground)]"
                  : "text-[var(--muted)]"
              }`}
            >
              3-Fasa 380V
            </button>
            <button
              type="button"
              onClick={() => onSupplyModeChange("1-PHASE-LAB")}
              className={`rounded-full px-2.5 py-1 font-medium transition ${
                supplyMode === "1-PHASE-LAB"
                  ? "bg-[var(--surface-solid)] text-[var(--foreground)]"
                  : "text-[var(--muted)]"
              }`}
            >
              1-Fasa Lab
            </button>
          </div>

          <div className="inline-flex rounded-full border border-[var(--line)] bg-[var(--surface-soft)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setChartType("bar")}
              className={`rounded-full px-2.5 py-1 font-medium transition ${
                chartType === "bar"
                  ? "bg-[var(--surface-solid)] text-[var(--foreground)]"
                  : "text-[var(--muted)]"
              }`}
            >
              Bar Fasa
            </button>
            <button
              type="button"
              onClick={() => setChartType("line")}
              className={`rounded-full px-2.5 py-1 font-medium transition ${
                chartType === "line"
                  ? "bg-[var(--surface-solid)] text-[var(--foreground)]"
                  : "text-[var(--muted)]"
              }`}
            >
              Tren kW
            </button>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-3">
          <span className="text-[11px] text-[var(--muted)]">Total Daya Aktif</span>
          <div className="mt-1 text-xl font-semibold tabular-nums">
            {demo ? `${totalPowerKw.toFixed(2)} kW` : "—"}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-3">
          <span className="text-[11px] text-[var(--muted)]">Energi Siklus</span>
          <div className="mt-1 text-xl font-semibold tabular-nums">
            {demo ? `${cycleEnergyKwh.toFixed(2)} kWh` : "—"}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-3">
          <span className="text-[11px] text-[var(--muted)]">Rata-rata PF</span>
          <div
            className={`mt-1 text-xl font-semibold tabular-nums ${
              hasLowPf ? "text-[var(--amber)]" : ""
            }`}
          >
            {demo ? avgPowerFactor.toFixed(2) : "—"}
          </div>
        </div>
      </div>

      {/* Recharts Visualization */}
      <div className="h-52 w-full rounded-xl border border-[var(--line)] bg-[var(--platen-frame)] p-2.5">
        {demo ? (
          <ResponsiveContainer width="100%" height="100%">
            {chartType === "bar" ? (
              <BarChart data={phases} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                <XAxis
                  dataKey="phase"
                  tick={{ fontSize: 11, fill: "var(--chart-tick)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--chart-tick)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface-solid)",
                    border: "1px solid var(--line)",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="powerKw" name="Daya (kW)" fill="var(--accent)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="current" name="Arus (A)" fill="var(--track-fill)" radius={[6, 6, 0, 0]} />
              </BarChart>
            ) : (
              <LineChart data={history} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                <XAxis
                  dataKey="time"
                  tick={{ fontSize: 10, fill: "var(--chart-tick)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--chart-tick)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface-solid)",
                    border: "1px solid var(--line)",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="totalKw"
                  name="Total kW"
                  stroke="var(--accent)"
                  strokeWidth={2.4}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="l2Kw"
                  name="Fasa L2 (kW)"
                  stroke="var(--amber)"
                  strokeWidth={1.8}
                  dot={false}
                />
              </LineChart>
            )}
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-[var(--muted)]">
            Menunggu data meter listrik dari gateway.
          </div>
        )}
      </div>

      {/* Phase Split Cards */}
      <div className="grid gap-2 sm:grid-cols-3">
        {phases.map((p) => {
          const lowPf = demo && p.powerFactor < 0.85;
          return (
            <div
              key={p.phase}
              className={`rounded-xl border p-2.5 text-xs ${
                lowPf
                  ? "border-[var(--zone-cold-border)] bg-[var(--warn-bg)] text-[var(--warn-text)]"
                  : "border-[var(--line)] bg-[var(--surface-soft)]"
              }`}
            >
              <div className="flex items-center justify-between font-semibold">
                <span className="inline-flex items-center gap-1">
                  <Bolt className="h-3.5 w-3.5" />
                  Fasa {p.phase}
                </span>
                <span>{demo ? `PF ${p.powerFactor.toFixed(2)}` : "—"}</span>
              </div>
              <div className="mt-1.5 flex justify-between text-[11px] tabular-nums opacity-90">
                <span>{demo ? `${p.voltage.toFixed(0)} V` : "—"}</span>
                <span>{demo ? `${p.current.toFixed(1)} A` : "—"}</span>
                <strong>{demo ? `${p.powerKw.toFixed(2)} kW` : "—"}</strong>
              </div>
            </div>
          );
        })}
      </div>

      {hasLowPf && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--zone-cold-border)] bg-[var(--warn-bg)] px-3 py-2 text-xs text-[var(--warn-text)]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Indikasi anomali daya: PF di bawah 0,85 pada salah satu fasa — periksa SSR atau elemen pemanas.
          </span>
        </div>
      )}
    </section>
  );
}
