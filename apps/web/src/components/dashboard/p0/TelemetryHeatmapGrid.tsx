"use client";

import { useState } from "react";
import {
  Flame,
  Gauge,
  Layers,
  Snowflake,
  Thermometer,
  Timer,
  Unlock,
} from "lucide-react";
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MachinePhase, ThermalZone } from "@/types/kalora";

interface TelemetryHeatmapGridProps {
  zones: ThermalZone[];
  zoneCount: 4 | 8;
  onZoneCountChange: (count: 4 | 8) => void;
  deltaTMax: number;
  phase: MachinePhase;
  onPhaseChange: (phase: MachinePhase) => void;
  dwellSeconds: number;
  targetDwellSeconds: number;
  demo: boolean;
}

const PHASE_META: Record<
  MachinePhase,
  { label: string; desc: string; toneClass: string }
> = {
  OPEN: {
    label: "OPEN",
    desc: "Platen terbuka · idle / muat cetakan",
    toneClass: "status-neutral",
  },
  CLAMPED: {
    label: "CLAMPED",
    desc: "Tekan aktif · pemanasan & difusi inti",
    toneClass: "status-good",
  },
  COOL_TRANSFER: {
    label: "COOL_TRANSFER",
    desc: "Pindah ke cold-press (target ≤120 dtk)",
    toneClass: "status-warning",
  },
};

function getZoneToneClasses(zone: ThermalZone): string {
  if (zone.health === "OVERHEAT") {
    return "border-red-600/40 bg-red-50 text-red-950 dark:border-red-400/50 dark:bg-red-950/55 dark:text-red-100";
  }
  if (zone.health === "WARMING") {
    return "border-[var(--zone-cold-border)] bg-[var(--warn-bg)] text-[var(--warn-text)]";
  }
  return "border-[var(--zone-border)] bg-[var(--zone-bg)] text-[var(--zone-text)]";
}

function formatDwell(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function TelemetryHeatmapGrid({
  zones,
  zoneCount,
  onZoneCountChange,
  deltaTMax,
  phase,
  onPhaseChange,
  dwellSeconds,
  targetDwellSeconds,
  demo,
}: TelemetryHeatmapGridProps) {
  const [selectedId, setSelectedId] = useState<number>(zones[0]?.id ?? 1);
  const activeZone = zones.find((z) => z.id === selectedId) ?? zones[0];
  const dwellPct = Math.min(
    100,
    Math.round((dwellSeconds / Math.max(targetDwellSeconds, 1)) * 100)
  );
  const phaseMeta = PHASE_META[phase];

  return (
    <section className="panel flex flex-col gap-5" aria-labelledby="p0-heatmap-title">
      <div className="section-head flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <Thermometer className="h-4 w-4 text-[var(--accent)]" />
            <h2 id="p0-heatmap-title">Heatmap Termal Platen &amp; Fase Mesin</h2>
          </div>
          <p>
            Array Type-K tepi platen ({zoneCount} zona) · ambang gradien ΔTmax &gt; 12°C
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-[var(--line)] bg-[var(--surface-soft)] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => onZoneCountChange(4)}
              className={`rounded-full px-3 py-1 font-medium transition ${
                zoneCount === 4
                  ? "bg-[var(--surface-solid)] text-[var(--foreground)] shadow-xs"
                  : "text-[var(--muted)]"
              }`}
            >
              4 Zona
            </button>
            <button
              type="button"
              onClick={() => onZoneCountChange(8)}
              className={`rounded-full px-3 py-1 font-medium transition ${
                zoneCount === 8
                  ? "bg-[var(--surface-solid)] text-[var(--foreground)] shadow-xs"
                  : "text-[var(--muted)]"
              }`}
            >
              8 Zona
            </button>
          </div>
          <span
            className={`status-tag ${
              !demo
                ? "status-neutral"
                : deltaTMax > 12
                  ? "status-hold"
                  : deltaTMax > 10
                    ? "status-warning"
                    : "status-good"
            }`}
          >
            {demo ? `ΔTmax ${deltaTMax.toFixed(1)}°C` : "Offline"}
          </span>
        </div>
      </div>

      {/* Phase Gauge Bar */}
      <div className="rounded-xl border border-[var(--line)] bg-[var(--platen-frame)] p-3.5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-[var(--accent)]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Fase Limit Switch &amp; Dwell
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {(["OPEN", "CLAMPED", "COOL_TRANSFER"] as MachinePhase[]).map((item) => {
              const IconComp =
                item === "OPEN" ? Unlock : item === "CLAMPED" ? Layers : Snowflake;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => onPhaseChange(item)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                    phase === item
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--background)]"
                      : "border-[var(--line)] bg-[var(--surface-solid)] text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  <IconComp className="h-3 w-3" />
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className={`status-tag ${phaseMeta.toneClass}`}>{phaseMeta.label}</span>
            <span className="text-xs text-[var(--muted)]">{phaseMeta.desc}</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium tabular-nums">
            <Timer className="h-3.5 w-3.5 text-[var(--muted)]" />
            <span>
              Dwell {demo ? formatDwell(dwellSeconds) : "--:--"} /{" "}
              {formatDwell(targetDwellSeconds)}
            </span>
          </div>
        </div>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--track)]">
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
            style={{ width: `${demo ? dwellPct : 0}%` }}
          />
        </div>
      </div>

      {/* Heatmap 4-8 Zones + Mini dT/dt Sparkline */}
      <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--platen-frame)] p-3">
          <div
            className={`grid gap-2.5 ${
              zoneCount === 8 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2"
            }`}
          >
            {zones.map((zone) => {
              const isSelected = activeZone?.id === zone.id;
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => setSelectedId(zone.id)}
                  className={`flex flex-col items-start rounded-tl-3xl rounded-br-3xl rounded-tr-md rounded-bl-md border p-3 text-left transition ${
                    demo
                      ? getZoneToneClasses(zone)
                      : "border-[var(--line)] bg-[var(--surface-soft)] text-[var(--muted)]"
                  } ${isSelected ? "ring-2 ring-[var(--accent)] ring-offset-1" : ""}`}
                >
                  <div className="flex w-full items-center justify-between text-[11px] font-semibold">
                    <span>{zone.label}</span>
                    <span className="opacity-80">
                      {demo ? `${zone.dTdt > 0 ? "+" : ""}${zone.dTdt}°/m` : "—"}
                    </span>
                  </div>
                  <strong className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums">
                    {demo ? `${zone.temperature.toFixed(1)}°C` : "—"}
                  </strong>
                  <span className="mt-1 line-clamp-1 text-[11px] opacity-85">
                    {zone.position}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 px-1 text-[11px] text-[var(--muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-[var(--zone-border)] bg-[var(--zone-bg)]" />
              Normal
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-[var(--zone-cold-border)] bg-[var(--warn-bg)]" />
              Warming (ΔT &gt; 10°C)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-red-500/45 bg-red-500/25" />
              Overheat / ΔTmax &gt; 12°C
            </span>
          </div>
        </div>

        {/* Mini LineChart dT/dt per zona */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-[var(--muted)]">
                Tren Laju Suhu (dT/dt) · {activeZone?.label}
              </span>
              <div className="mt-0.5 flex items-baseline gap-2">
                <strong className="text-xl font-semibold tabular-nums">
                  {demo && activeZone ? `${activeZone.temperature.toFixed(1)}°C` : "—"}
                </strong>
                <span className="inline-flex items-center gap-1 text-xs text-[var(--muted)]">
                  <Flame className="h-3 w-3 text-[var(--amber)]" />
                  {demo && activeZone ? `${activeZone.dTdt} °C/mnt` : "Menunggu"}
                </span>
              </div>
            </div>
            <span
              className={`status-tag ${
                !demo
                  ? "status-neutral"
                  : activeZone?.health === "OVERHEAT"
                    ? "status-hold"
                    : activeZone?.health === "WARMING"
                      ? "status-warning"
                      : "status-good"
              }`}
            >
              {demo ? activeZone?.health : "OFFLINE"}
            </span>
          </div>

          <div className="mt-2 h-36 w-full">
            {demo && activeZone ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={activeZone.history} margin={{ top: 6, right: 8, left: -24, bottom: 0 }}>
                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 10, fill: "var(--chart-tick)" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    domain={["auto", "auto"]}
                    tick={{ fontSize: 10, fill: "var(--chart-tick)" }}
                    tickLine={false}
                    axisLine={false}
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
                    dataKey="temp"
                    name="Suhu (°C)"
                    stroke="var(--accent)"
                    strokeWidth={2.2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[var(--muted)]">
                Aktifkan simulasi atau sambungkan sensor Type-K.
              </div>
            )}
          </div>
          <p className="mt-1 text-[11px] text-[var(--muted)]">
            Penurunan laju dT/dt di &gt;100°C menandakan penguapan air bahan baku (perlu venting).
          </p>
        </div>
      </div>
    </section>
  );
}
