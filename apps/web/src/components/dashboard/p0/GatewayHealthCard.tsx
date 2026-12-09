"use client";

import { AlertCircle, Cpu, HardDrive, RefreshCw, Wifi, WifiOff } from "lucide-react";
import {
  Area,
  AreaChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";
import type { GatewayConnectionStatus, GatewayHealth } from "@/types/kalora";

interface GatewayHealthCardProps {
  gateway: GatewayHealth;
  onSimulateStatus?: (status: GatewayConnectionStatus) => void;
  demo: boolean;
}

const STATUS_STYLE: Record<
  GatewayConnectionStatus,
  {
    label: string;
    dotClass: string;
    pingClass: string;
    tagClass: string;
    stroke: string;
  }
> = {
  CONNECTED: {
    label: "Terhubung · Real-Time",
    dotClass: "bg-emerald-500",
    pingClass: "bg-emerald-400",
    tagClass: "status-good",
    stroke: "var(--accent)",
  },
  RESYNCING: {
    label: "Re-syncing Buffer",
    dotClass: "bg-amber-500",
    pingClass: "bg-amber-400",
    tagClass: "status-warning",
    stroke: "#d97706",
  },
  OFFLINE: {
    label: "Offline · Data Basi",
    dotClass: "bg-red-500",
    pingClass: "bg-red-400",
    tagClass: "status-hold",
    stroke: "#ef4444",
  },
};

function SignalBars({ rssiDbm, offline }: { rssiDbm: number; offline: boolean }) {
  const level = offline ? 0 : rssiDbm > -60 ? 4 : rssiDbm > -70 ? 3 : rssiDbm > -80 ? 2 : 1;
  return (
    <div className="flex items-end gap-0.5" title={`RSSI ${rssiDbm} dBm`}>
      {[1, 2, 3, 4].map((bar) => (
        <span
          key={bar}
          className={`w-1 rounded-full transition-all ${
            bar <= level ? "bg-[var(--accent)]" : "bg-[var(--track)]"
          }`}
          style={{ height: `${bar * 4 + 2}px` }}
        />
      ))}
    </div>
  );
}

export function GatewayHealthCard({
  gateway,
  onSimulateStatus,
  demo,
}: GatewayHealthCardProps) {
  const effectiveStatus: GatewayConnectionStatus = demo ? gateway.status : "OFFLINE";
  const style = STATUS_STYLE[effectiveStatus];
  const syncRatio =
    gateway.seq > 0 ? Math.min(100, Math.round((gateway.ackSeq / gateway.seq) * 100)) : 100;

  const bufferDonut = [
    { name: "Terpakai", value: gateway.bufferUsagePct, color: style.stroke },
    { name: "Kosong", value: Math.max(0, 100 - gateway.bufferUsagePct), color: "var(--track)" },
  ];

  // Visual seq vs ack_seq stream series
  const streamHistory = Array.from({ length: 7 }, (_, i) => {
    const offset = 6 - i;
    const seqVal = Math.max(0, gateway.seq - offset * 4);
    const gap =
      effectiveStatus === "CONNECTED"
        ? 0
        : effectiveStatus === "RESYNCING"
          ? Math.max(0, gateway.pendingPackets - i * 2)
          : gateway.pendingPackets;
    return {
      tick: `T-${offset * 5}s`,
      seq: seqVal,
      ack: Math.max(0, seqVal - gap),
      buffered: gap,
    };
  });

  return (
    <section className="panel flex h-full flex-col gap-4" aria-labelledby="p0-gateway-title">
      <div className="section-head flex-wrap">
        <div className="flex items-start gap-3">
          <div className="relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[14px_3px_14px_3px] border border-[var(--line)] bg-[var(--surface-soft)]">
            <Cpu className="h-4 w-4 text-[var(--accent)]" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span
                className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${style.pingClass}`}
              />
              <span className={`relative inline-flex h-3 w-3 rounded-full ${style.dotClass}`} />
            </span>
          </div>
          <div>
            <h2 id="p0-gateway-title">Gateway ESP32-S3 &amp; LittleFS</h2>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-[var(--muted)]">
              <span>{gateway.deviceId}</span>
              <SignalBars rssiDbm={gateway.rssiDbm} offline={effectiveStatus === "OFFLINE"} />
              <span className="tabular-nums">{demo ? `${gateway.rssiDbm} dBm` : "—"}</span>
            </div>
          </div>
        </div>

        <span className={`status-tag ${style.tagClass}`}>{style.label}</span>
      </div>

      {/* Visual Split: Donut Buffer Gauge + AreaChart Packet Buffer */}
      <div className="grid flex-1 gap-3 sm:grid-cols-[0.42fr_0.58fr]">
        {/* Donut Gauge LittleFS */}
        <div className="flex flex-col items-center justify-center rounded-[18px_4px_18px_4px] border border-[var(--line)] bg-[var(--surface-soft)] p-3">
          <div className="relative h-28 w-28">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={bufferDonut}
                  dataKey="value"
                  innerRadius={34}
                  outerRadius={48}
                  startAngle={90}
                  endAngle={-270}
                  stroke="none"
                >
                  {bufferDonut.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <strong className="text-lg font-bold tabular-nums">{gateway.bufferUsagePct}%</strong>
              <span className="text-[10px] text-[var(--muted)]">LittleFS</span>
            </div>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] font-medium">
            <HardDrive className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>Buffer {gateway.bufferCapacityDays} Hari</span>
          </div>
          <span className="mt-0.5 font-mono text-[10px] text-[var(--muted)]">
            {gateway.pendingPackets} antrean · {syncRatio}% ack
          </span>
        </div>

        {/* AreaChart Antrean Paket (seq - ack_seq) */}
        <div className="flex flex-col justify-between rounded-[18px_4px_18px_4px] border border-[var(--line)] bg-[var(--platen-frame)] p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">Antrean Store-and-Forward</span>
            <span className="font-mono text-[10px] text-[var(--muted)]">
              #{gateway.ackSeq} / #{gateway.seq}
            </span>
          </div>
          <div className="mt-1 min-h-[140px] flex-1 w-full">
            {demo ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={streamHistory} margin={{ top: 6, right: 4, left: 4, bottom: 0 }}>
                  <XAxis
                    dataKey="tick"
                    tick={{ fontSize: 10, fill: "var(--chart-tick)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                  formatter={(value) => (typeof value === "number" ? Number(value.toFixed(2)) : value)}
                    itemStyle={{ color: "var(--foreground)" }}
                    labelStyle={{ color: "var(--muted)" }}
                    contentStyle={{
                      background: "var(--surface-solid)",
                      border: "1px solid var(--line)",
                      borderRadius: "12px 3px 12px 3px",
                      fontSize: "11px",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="buffered"
                    name="Paket Tertahan"
                    stroke={style.stroke}
                    fill={style.stroke}
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[var(--muted)]">
                Offline
              </div>
            )}
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--muted)]">
            <span className="inline-flex items-center gap-1">
              {effectiveStatus === "OFFLINE" ? (
                <WifiOff className="h-3 w-3 text-red-500" />
              ) : (
                <Wifi className="h-3 w-3 text-[var(--accent)]" />
              )}
              {demo ? `${gateway.staleSeconds} dtk lalu` : "Belum terhubung"}
            </span>
            <span>{gateway.isStale ? "Stale Data" : "Idempoten OK"}</span>
          </div>
        </div>
      </div>

      {(gateway.isStale || effectiveStatus === "OFFLINE") && demo && (
        <div className="flex items-center gap-2 rounded-[14px_3px_14px_3px] border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            Stale ({gateway.staleSeconds} dtk): paket aman di LittleFS untuk re-sync `seq/ack_seq`.
          </span>
        </div>
      )}

      {/* Compact Operational Metrics Strip */}
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-2">
          <span className="block text-[10px] text-[var(--muted)]">Interval Kirim</span>
          <strong className="tabular-nums">{demo ? "3 dtk" : "—"}</strong>
        </div>
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-2">
          <span className="block text-[10px] text-[var(--muted)]">Ack Ratio</span>
          <strong className="tabular-nums">{demo ? `${syncRatio}%` : "—"}</strong>
        </div>
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-2">
          <span className="block text-[10px] text-[var(--muted)]">Antrean</span>
          <strong className="tabular-nums">{demo ? `${gateway.pendingPackets} pkt` : "—"}</strong>
        </div>
      </div>

      {onSimulateStatus && demo && (
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-2.5 text-xs">
          <span className="text-[var(--muted)]">Simulasi jaringan:</span>
          <div className="p0-segment">
            {(["CONNECTED", "RESYNCING", "OFFLINE"] as GatewayConnectionStatus[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => onSimulateStatus(st)}
                className={gateway.status === st ? "active" : undefined}
              >
                {st === "RESYNCING" && <RefreshCw className="h-3 w-3" />}
                {st}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
