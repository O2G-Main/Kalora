"use client";

import { useState } from "react";
import { ArrowRight, Building2, Lock, Shield, UserCheck } from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AccessRole, AuditLogEntry } from "@/types/kalora";

interface AuditLogVisualizerProps {
  logs: AuditLogEntry[];
  demo: boolean;
}

const ROLE_TONE: Record<AccessRole, string> = {
  OPERATOR: "status-good",
  TECHNICIAN: "status-warning",
  SUPERVISOR: "status-hold",
  AUDITOR: "status-neutral",
};

const ROLE_COLORS: Record<AccessRole, string> = {
  OPERATOR: "var(--accent)",
  TECHNICIAN: "var(--amber)",
  SUPERVISOR: "#ef4444",
  AUDITOR: "var(--track-fill)",
};

export function AuditLogVisualizer({ logs, demo }: AuditLogVisualizerProps) {
  const [roleFilter, setRoleFilter] = useState<AccessRole | "ALL">("ALL");

  const filtered =
    roleFilter === "ALL" ? logs : logs.filter((entry) => entry.role === roleFilter);

  // Visual chart data: count events by Role
  const roleSummary = (["OPERATOR", "TECHNICIAN", "SUPERVISOR", "AUDITOR"] as AccessRole[]).map(
    (role) => ({
      role,
      count: logs.filter((l) => l.role === role).length,
      color: ROLE_COLORS[role],
    })
  );

  return (
    <section className="panel flex flex-col gap-5" aria-labelledby="p0-audit-title">
      <div className="section-head flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-[var(--accent)]" />
            <h2 id="p0-audit-title">Audit Trail Append-Only &amp; Isolasi Tenant</h2>
          </div>
          <p>
            Visualisasi distribusi peristiwa per peran &amp; jejak perubahan tak-terubah
          </p>
        </div>

        <div className="p0-segment">
          {(["ALL", "OPERATOR", "TECHNICIAN", "SUPERVISOR"] as const).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setRoleFilter(role)}
              className={roleFilter === role ? "active" : undefined}
            >
              {role === "ALL" ? "Semua Peran" : role}
            </button>
          ))}
        </div>
      </div>

      {!demo ? (
        <div className="chart-empty">
          <span>Belum ada log audit aktif.</span>
          <small>Aktifkan simulasi atau sambungkan ledger PostgreSQL append-only.</small>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
          {/* Left: Visual BarChart by Role + Tenant Isolation Card */}
          <div className="flex flex-col gap-3">
            <div className="rounded-[18px_4px_18px_4px] border border-[var(--line)] bg-[var(--surface-soft)] p-4">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Distribusi Event per Peran</span>
                <span className="text-[var(--muted)]">{logs.length} Event</span>
              </div>
              <div className="mt-3 h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={roleSummary}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                  >
                    <XAxis type="number" hide allowDecimals={false} />
                    <YAxis
                      type="category"
                      dataKey="role"
                      width={86}
                      tick={{ fontSize: 11, fill: "var(--chart-tick)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                  formatter={(value) => (typeof value === "number" ? Number(value.toFixed(2)) : value)}
                      cursor={{ fill: "var(--surface-soft)", opacity: 0.55 }}
                      itemStyle={{ color: "var(--foreground)" }}
                    labelStyle={{ color: "var(--muted)" }}
                    contentStyle={{
                        background: "var(--surface-solid)",
                        border: "1px solid var(--line)",
                        borderRadius: "12px 3px 12px 3px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="count" name="Jumlah Event" radius={[0, 8, 8, 0]} barSize={20}>
                      {roleSummary.map((entry) => (
                        <Cell key={entry.role} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-[18px_4px_18px_4px] border border-[var(--line)] bg-[var(--platen-frame)] p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Building2 className="h-4 w-4 text-[var(--accent)]" />
                  Isolasi Tenant Aktif
                </span>
                <span className="status-tag status-good">ROBRIES-SBY-01</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-[14px_3px_14px_3px] border border-[var(--line)] bg-[var(--surface-solid)] p-2.5">
                  <span className="text-[10px] text-[var(--muted)]">Kebijakan Ledger</span>
                  <div className="mt-0.5 font-semibold">Append-Only</div>
                </div>
                <div className="rounded-[14px_3px_14px_3px] border border-[var(--line)] bg-[var(--surface-solid)] p-2.5">
                  <span className="text-[10px] text-[var(--muted)]">Akses Lintas Tenant</span>
                  <div className="mt-0.5 font-semibold text-[var(--good-text)]">Ditolak</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Visual Timeline Diff Cards */}
          <div className="relative space-y-3 pl-5 before:absolute before:top-2 before:bottom-2 before:left-2 before:w-px before:bg-[var(--line)]">
            {filtered.map((entry) => (
              <article
                key={entry.id}
                className="relative rounded-[18px_4px_18px_4px] border border-[var(--line)] bg-[var(--platen-frame)] p-3.5"
              >
                <span
                  className="absolute top-5 -left-[17px] h-2.5 w-2.5 rounded-full border-2 border-[var(--surface-solid)] bg-[var(--accent)]"
                  aria-hidden="true"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold">{entry.action}</span>
                    <span className="rounded-full border border-[var(--line)] bg-[var(--surface-solid)] px-2 py-0.5 font-mono text-[10px] text-[var(--muted)]">
                      {entry.entityId}
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--muted)] tabular-nums">
                    {entry.timestamp}
                  </span>
                </div>

                <div className="mt-2.5 grid items-center gap-2 rounded-[14px_3px_14px_3px] border border-[var(--line)] bg-[var(--surface-solid)] p-2 text-xs sm:grid-cols-[1fr_auto_1fr]">
                  <div className="truncate rounded-lg bg-[var(--surface-soft)] px-2.5 py-1 font-mono text-[11px] text-[var(--muted)]">
                    {entry.oldValue}
                  </div>
                  <ArrowRight className="mx-auto h-3.5 w-3.5 text-[var(--accent)]" />
                  <div className="truncate rounded-lg bg-[var(--good-bg)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--good-text)]">
                    {entry.newValue}
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <UserCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                      {entry.actor}
                    </span>
                    <span className={`status-tag !px-2 !py-0.5 !text-[10px] ${ROLE_TONE[entry.role]}`}>
                      <Shield className="mr-1 h-2.5 w-2.5" />
                      {entry.role}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-[var(--muted)]">{entry.hash}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
