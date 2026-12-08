"use client";

import { useState } from "react";
import { Droplets, QrCode, Scale, ShieldAlert, Sparkles, X } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { FeedstockBatch } from "@/types/kalora";

interface FeedstockBatchModalProps {
  open: boolean;
  onClose: () => void;
  activeBatch: FeedstockBatch;
  onSaveBatch: (batch: FeedstockBatch) => void;
}

const PRESET_QR_BATCHES: Array<{
  label: string;
  qrCode: string;
  supplier: string;
  origin: string;
  hdpeRatio: number;
  weightKg: number;
  moisturePct: number;
}> = [
  {
    label: "Tutup Botol HDPE Dominan (Kering)",
    qrCode: "KLR:FB-2026-090:HDPE85-PP15:20.2KG",
    supplier: "Bank Sampah Induk Surabaya",
    origin: "Tutup Botol HD · Kering",
    hdpeRatio: 85,
    weightKg: 20.2,
    moisturePct: 1.4,
  },
  {
    label: "Campuran PP/HDPE Lembap (Perlu Venting)",
    qrCode: "KLR:FB-2026-091:HDPE60-PP40:16.8KG",
    supplier: "Mitra Cacah Gresik",
    origin: "Kemasan Cup & Tutup · Sisa Cuci",
    hdpeRatio: 60,
    weightKg: 16.8,
    moisturePct: 4.9,
  },
];

export function FeedstockBatchModal({
  open,
  onClose,
  activeBatch,
  onSaveBatch,
}: FeedstockBatchModalProps) {
  const [qrCode, setQrCode] = useState(activeBatch.qrCode);
  const [supplier, setSupplier] = useState(activeBatch.supplier);
  const [hdpeRatio, setHdpeRatio] = useState(activeBatch.hdpeRatio);
  const [weightKg, setWeightKg] = useState(activeBatch.weightKg);
  const [moisturePct, setMoisturePct] = useState(activeBatch.moisturePct);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const ppRatio = 100 - hdpeRatio;
  const isMoist = moisturePct > 2.5;

  const donutData = [
    { name: "HDPE", value: hdpeRatio, color: "var(--accent)" },
    { name: "PP", value: ppRatio, color: "var(--amber)" },
  ];

  function applyPreset(preset: (typeof PRESET_QR_BATCHES)[number]) {
    setQrCode(preset.qrCode);
    setSupplier(preset.supplier);
    setHdpeRatio(preset.hdpeRatio);
    setWeightKg(preset.weightKg);
    setMoisturePct(preset.moisturePct);
    setError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!qrCode.trim().startsWith("KLR:")) {
      setError("Format QR tidak dikenal. Pastikan awalan kode batch adalah 'KLR:'.");
      return;
    }
    if (weightKg <= 0 || weightKg > 100) {
      setError("Massa batch tidak masuk akal (harus antara 0,5 – 100 kg per siklus).");
      return;
    }

    const parts = qrCode.split(":");
    const batchId = parts[1] || `FB-2026-${Math.floor(100 + Math.random() * 899)}`;

    onSaveBatch({
      id: batchId,
      qrCode: qrCode.trim(),
      supplier: supplier.trim() || "Pemasok Terdaftar",
      origin: isMoist ? "Cacahan Pascakonsumsi · Perlu Venting" : "Cacahan Pascakonsumsi · Siap Press",
      hdpeRatio,
      ppRatio,
      weightKg,
      moisturePct,
      moistureStatus: isMoist ? "LEMBAP_VENTING" : "KERING",
      regrindPct: activeBatch.regrindPct,
      regrindCycles: activeBatch.regrindCycles,
      scannedAt: new Date().toISOString(),
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <div className="w-full max-w-2xl rounded-[18px_4px_18px_4px] border border-[var(--line)] bg-[var(--surface-solid)] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-[14px_3px_14px_3px] bg-[var(--surface-soft)] text-[var(--accent)]">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h2 id="qr-modal-title" className="text-lg font-semibold tracking-tight">
                Pemindaian QR &amp; Komposisi Feedstock
              </h2>
              <p className="text-xs text-[var(--muted)]">
                F04 · Identifikasi batch cacahan, rasio HDPE/PP, berat, &amp; status kelembapan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal QR"
            className="rounded-full p-2 text-[var(--muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--foreground)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Preset Quick Scan Simulation */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs text-[var(--muted)]">
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
            Simulasi Scan QR:
          </span>
          {PRESET_QR_BATCHES.map((preset) => (
            <button
              key={preset.qrCode}
              type="button"
              onClick={() => applyPreset(preset)}
              className="rounded-full border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-1 text-xs font-medium hover:border-[var(--accent)]"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 grid gap-5 md:grid-cols-[1.1fr_0.9fr]">
          {/* Form Input */}
          <div className="flex flex-col gap-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                Kode QR Batch
              </label>
              <input
                type="text"
                value={qrCode}
                onChange={(e) => {
                  setQrCode(e.target.value);
                  setError(null);
                }}
                className="w-full rounded-[14px_3px_14px_3px] border border-[var(--line)] bg-[var(--platen-frame)] px-3 py-2 font-mono text-xs focus:border-[var(--accent)] focus:outline-none"
                placeholder="KLR:FB-2026-090:HDPE85-PP15:20KG"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                Pemasok / Asal Bahan
              </label>
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className="w-full rounded-[14px_3px_14px_3px] border border-[var(--line)] bg-[var(--platen-frame)] px-3 py-2 text-xs focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-[var(--muted)]">Rasio Campuran (HDPE / PP)</span>
                <strong className="tabular-nums">
                  {hdpeRatio}% HDPE · {ppRatio}% PP
                </strong>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={hdpeRatio}
                onChange={(e) => setHdpeRatio(Number(e.target.value))}
                className="w-full accent-[var(--accent)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 flex items-center gap-1 text-xs text-[var(--muted)]">
                  <Scale className="h-3.5 w-3.5" />
                  Berat (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={weightKg}
                  onChange={(e) => {
                    setWeightKg(Number(e.target.value));
                    setError(null);
                  }}
                  className="w-full rounded-[14px_3px_14px_3px] border border-[var(--line)] bg-[var(--platen-frame)] px-3 py-2 text-xs tabular-nums focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1 text-xs text-[var(--muted)]">
                  <Droplets className="h-3.5 w-3.5" />
                  Kelembapan (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={25}
                  value={moisturePct}
                  onChange={(e) => setMoisturePct(Number(e.target.value))}
                  className="w-full rounded-[14px_3px_14px_3px] border border-[var(--line)] bg-[var(--platen-frame)] px-3 py-2 text-xs tabular-nums focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-[14px_3px_14px_3px] border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Visual Donut + Moisture Gauge */}
          <div className="flex flex-col justify-between rounded-[18px_4px_18px_4px] border border-[var(--line)] bg-[var(--surface-soft)] p-4">
            <div className="text-center">
              <span className="text-xs font-semibold text-[var(--muted)]">
                Komposisi Polimer
              </span>
              <div className="relative mx-auto h-40 w-40">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={44}
                      outerRadius={64}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {donutData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => (typeof value === "number" ? Number(value.toFixed(2)) : value)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <strong className="text-base font-bold tabular-nums">{hdpeRatio}%</strong>
                  <span className="text-[10px] text-[var(--muted)]">HDPE</span>
                </div>
              </div>
              <div className="flex justify-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
                  HDPE {hdpeRatio}%
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--amber)]" />
                  PP {ppRatio}%
                </span>
              </div>
            </div>

            {/* Moisture Status Gauge */}
            <div className="mt-4 rounded-[14px_3px_14px_3px] border border-[var(--line)] bg-[var(--surface-solid)] p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--muted)]">Status Kelembapan</span>
                <span className={`status-tag ${isMoist ? "status-warning" : "status-good"}`}>
                  {isMoist ? "Lembap · Venting" : "Kering · Aman"}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--track)]">
                <div
                  className={`h-full rounded-full transition-all ${
                    isMoist ? "bg-amber-500" : "bg-[var(--accent)]"
                  }`}
                  style={{ width: `${Math.min(100, moisturePct * 12)}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-[var(--muted)]">
                {isMoist
                  ? "Kadar air >2,5% menyerap kalor laten; disarankan siklus breathing."
                  : "Kadar air rendah; difusi panas inti optimal."}
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2 md:col-span-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[var(--line)] px-4 py-2 text-xs font-medium text-[var(--muted)] hover:text-[var(--foreground)]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-full bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--background)] hover:opacity-90"
            >
              Tautkan Batch ke Siklus Aktif
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
