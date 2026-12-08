"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Clock, GitBranch, PauseCircle, ShieldCheck } from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ContextGraphNode, LineageStatus } from "@/types/kalora";

interface ContextGraphLineageProps {
  nodes: ContextGraphNode[];
  demo: boolean;
}

const STATUS_BADGE: Record<LineageStatus, { label: string; className: string; pct: number; color: string }> = {
  PASS: { label: "PASS", className: "status-good", pct: 100, color: "var(--accent)" },
  HOLD: { label: "HOLD", className: "status-hold", pct: 65, color: "var(--amber)" },
  PENDING: { label: "PENDING", className: "status-neutral", pct: 25, color: "var(--track-fill)" },
};

function StatusIcon({ status }: { status: LineageStatus }) {
  if (status === "PASS") return <CheckCircle2 className="h-3.5 w-3.5 text-[var(--good-text)]" />;
  if (status === "HOLD") return <PauseCircle className="h-3.5 w-3.5 text-[var(--warn-text)]" />;
  return <Clock className="h-3.5 w-3.5 text-[var(--muted)]" />;
}

export function ContextGraphLineage({ nodes, demo }: ContextGraphLineageProps) {
  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id ?? "");
  const selectedNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];

  const completionChart = nodes.map((n) => {
    const st = demo ? n.status : "PENDING";
    return {
      name: n.title.replace(" ", "\n"),
      short: n.type.slice(0, 6),
      progress: STATUS_BADGE[st].pct,
      color: STATUS_BADGE[st].color,
      status: st,
    };
  });

  return (
    <section className="panel flex flex-col gap-5" aria-labelledby="p0-lineage-title">
      <div className="section-head flex-wrap">
        <div>
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-[var(--accent)]" />
            <h2 id="p0-lineage-title">Context Graph &amp; Silsilah Batch (Lineage)</h2>
          </div>
          <p>
            Alur node end-to-end dengan provenance audit hash
          </p>
        </div>
        <span className="status-tag status-neutral">6 Node Terhubung</span>
      </div>

      {/* Horizontal Visual Node Flow Timeline */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-stretch lg:overflow-x-auto lg:pb-2">
        {nodes.map((node, index) => {
          const isSelected = selectedNode?.id === node.id;
          const badge = STATUS_BADGE[demo ? node.status : "PENDING"];
          return (
            <div key={node.id} className="flex flex-col items-center gap-2 lg:flex-row">
              <button
                type="button"
                onClick={() => setSelectedId(node.id)}
                className={`flex w-full min-w-[180px] flex-col justify-between rounded-[18px_4px_18px_4px] border p-3.5 text-left transition lg:h-full ${
                  isSelected
                    ? "border-[var(--accent)] bg-[var(--surface-soft)] ring-1 ring-[var(--accent)]"
                    : "border-[var(--line)] bg-[var(--platen-frame)] hover:border-[var(--accent)]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--muted)]">
                      <StatusIcon status={demo ? node.status : "PENDING"} />
                      {node.type}
                    </span>
                    <span className={`status-tag !px-2 !py-0.5 !text-[10px] ${badge.className}`}>
                      {badge.label}
                    </span>
                  </div>
                  <div className="mt-2 text-sm font-semibold">{node.title}</div>
                  <div className="text-[11px] text-[var(--muted)]">{node.id}</div>
                </div>

                {/* Visual Progress Bar per Node */}
                <div className="mt-3">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--track)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${badge.pct}%`, backgroundColor: badge.color }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="text-[var(--muted)]">{node.metrics[0]?.label}</span>
                    <strong className="tabular-nums">{demo ? node.metrics[0]?.value : "—"}</strong>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between border-t border-[var(--line)] pt-2 text-[10px] text-[var(--muted)]">
                  <span className="font-mono">{node.auditHash}</span>
                  <span>{node.timestamp}</span>
                </div>
              </button>

              {index < nodes.length - 1 && (
                <ArrowRight
                  className="h-4 w-4 shrink-0 rotate-90 text-[var(--muted)] lg:rotate-0"
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Visual Stage Completion Chart + Selected Node Provenance */}
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-[18px_4px_18px_4px] border border-[var(--line)] bg-[var(--surface-soft)] p-4">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>Kesiapan Tiap Tahap Lineage (%)</span>
            <span className="text-[var(--muted)]">Menuju CarbonPassport</span>
          </div>
          <div className="mt-2 h-40 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={completionChart} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <XAxis
                  dataKey="short"
                  tick={{ fontSize: 10, fill: "var(--chart-tick)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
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
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="progress" name="Kelengkapan (%)" radius={[6, 6, 0, 0]} barSize={24}>
                  {completionChart.map((entry) => (
                    <Cell key={entry.short} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {selectedNode && (
          <div className="flex flex-col justify-between rounded-[18px_4px_18px_4px] border border-[var(--line)] bg-[var(--surface-soft)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
                <span className="text-sm font-semibold">
                  {selectedNode.title} ({selectedNode.id})
                </span>
              </div>
              <span className="rounded-full border border-[var(--line)] bg-[var(--surface-solid)] px-3 py-1 font-mono text-[11px] text-[var(--muted)]">
                {selectedNode.auditHash}
              </span>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {selectedNode.metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-[14px_3px_14px_3px] border border-[var(--line)] bg-[var(--surface-solid)] px-3 py-2"
                >
                  <span className="text-[10px] text-[var(--muted)]">{metric.label}</span>
                  <div className="mt-0.5 text-sm font-semibold tabular-nums">
                    {demo ? metric.value : "—"}
                  </div>
                </div>
              ))}
            </div>

            {selectedNode.note && (
              <p className="mt-3 text-xs text-[var(--muted)]">{selectedNode.note}</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
