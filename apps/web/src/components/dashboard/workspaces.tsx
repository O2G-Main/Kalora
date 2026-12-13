"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { demoEmissionsKg, energyByPhase, type CompletedCycle, type DemoDataset, type EnergyPhases } from "@/lib/telemetry-history";

export const sections = {
  overview: { label: "Beranda", tabs: ["Ringkasan mesin"] },
  production: { label: "Produksi", tabs: ["Siklus & QC", "Batch & Bahan"] },
  analysis: { label: "Analisis", tabs: ["Peta suhu", "Rekomendasi", "Energi & laporan"] },
  telemetry: { label: "Telemetri", tabs: ["Ringkasan telemetri"] },
  settings: { label: "Pengaturan", tabs: ["Mesin & akses"] },
} as const;
export type Section = keyof typeof sections;
const fmt = (n: number, digits = 1) => n.toLocaleString("id-ID", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const keys = ["heatingKwh", "holdingKwh", "coolingKwh", "idleKwh"] as const;
const phaseNames = ["Pemanasan", "Penahanan", "Pendinginan", "Idle"];

function Panel({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return <section className="panel feature-panel"><div className="section-head"><div><h2>{title}</h2>{note && <p>{note}</p>}</div></div>{children}</section>;
}
function Rows({ items }: { items: { label: string; value: string }[] }) {
  return <div className="feature-rows">{items.map(({ label, value }) => <div className="feature-row" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>;
}
function Bars({ title, values, labels, unit }: { title: string; values: number[]; labels: string[]; unit: string }) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values);
  const minIdx = values.indexOf(min);
  const maxIdx = values.indexOf(max);
  const hasMinHighlight = values.length > 1 && max !== min;

  return (
    <Panel title={title} note="Data simulasi">
      <div
        className="feature-bars my-auto flex-1 content-center"
        role="img"
        aria-label={`${title}: ${labels.map((label, index) => `${label} ${fmt(values[index])} ${unit}`).join(", ")}`}
      >
        {values.map((value, index) => (
          <div className="feature-bar" key={labels[index]}>
            <span>{labels[index]}</span>
            <div className="feature-track">
              <i
                style={{
                  width: `${(value / max) * 100}%`,
                  background: hasMinHighlight && index === minIdx ? "var(--amber)" : undefined,
                }}
              />
            </div>
            <strong>{fmt(value)} {unit}</strong>
          </div>
        ))}
      </div>
      <div className="sim-readout mt-auto pt-3">
        <span>Tertinggi <strong>{labels[maxIdx]} · {fmt(max)} {unit}</strong></span>
        <span>Terendah <strong>{labels[minIdx]} · {fmt(min)} {unit}</strong></span>
        <span>Selisih <strong>{fmt(max - min)} {unit}</strong></span>
      </div>
    </Panel>
  );
}
function Trend({ cycle }: { cycle: CompletedCycle }) {
  const values = cycle.tempSeries;
  const chartData = values.map((temp, index) => ({
    sample: `S${index + 1}`,
    temp,
  }));
  return (
    <Panel title={`Z3 · ${cycle.id}`} note="SIMULASI · sampel berurutan tanpa waktu; bukan suhu inti">
      <div
        className="mt-3 h-60 w-full"
        role="img"
        aria-label={`Suhu Z3 ${cycle.id}: ${values.join(", ")} derajat Celsius, sampel berurutan tanpa cap waktu`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
            <XAxis
              dataKey="sample"
              tick={{ fontSize: 11, fill: "var(--chart-tick)" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              domain={[0, "auto"]}
              tickFormatter={(v) => `${v}°`}
              tick={{ fontSize: 11, fill: "var(--chart-tick)" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              formatter={(value) => [`${fmt(Number(value), 0)} °C`, "Suhu Z3"]}
              contentStyle={{
                background: "var(--surface-solid)",
                border: "1px solid var(--line)",
                borderRadius: "10px",
                fontSize: "12px",
              }}
            />
            <Area
              type="monotone"
              dataKey="temp"
              stroke="var(--accent)"
              fill="var(--accent)"
              fillOpacity={0.14}
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: "var(--accent)", strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="sim-readout">
        <span>Awal <strong>{fmt(values[0], 0)} °C</strong></span>
        <span>Akhir <strong>{fmt(values.at(-1)!, 0)} °C</strong></span>
        <span>{values.length} sampel</span>
      </div>
    </Panel>
  );
}
function PhaseBar({ phases, total }: { phases: EnergyPhases; total: number }) {
  return <><div className="sim-stack" role="img" aria-label={keys.map((key, i) => `${phaseNames[i]} ${fmt(phases[key])} kWh`).join(", ")}>{keys.map((key, i) => <span key={key} className={`sim-phase-${i}`} style={{ width: `${phases[key] / total * 100}%` }} />)}</div><div className="sim-legend">{keys.map((key, i) => <span key={key}><i className={`sim-phase-${i}`} />{phaseNames[i]} <strong>{fmt(phases[key])} kWh</strong></span>)}</div></>;
}
function Table({ headers, rows }: { headers: string[]; rows: React.ReactNode[][] }) {
  return <div className="sim-table-wrap"><table className="sim-table"><thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody></table></div>;
}
function Status({ value }: { value: string }) { return <span className={`status-tag ${value.startsWith("Lolos") ? "status-good" : "status-hold"}`}>{value.split(":")[0]}</span>; }
function Notice({ children }: { children: React.ReactNode }) { return <p className="feature-notice">{children}</p>; }

export function Workspaces({ section, tab, demo, data, onGo, onCycleChange, selectedCycle, qc, onQc }: {
  section: Section; tab: string; demo: boolean; data: DemoDataset; onGo: (section: Section, tab: string) => void;
  onCycleChange: (id: string) => void; selectedCycle: string; qc: Record<string, string>; onQc: (id: string, outcome: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState<{ id: string; outcome: string } | null>(null);
  const [feedback, setFeedback] = useState("");
  const [filter, setFilter] = useState("Semua");
  const { cycles, cycleDetails, batches, batchSummaries, zones, materialLots, equipment, sensors, demoEmissionFactor } = data;
  const [batchId, setBatchId] = useState(data.batches[2]?.id ?? data.batches[0]?.id ?? "");
  // The telemetry page is rendered by the dashboard shell with P0 components.
  if (section === "telemetry") return null;
  // History can be empty only while the demo dataset is off; keep the existing no-data panel.
  if (!demo || cycles.length === 0 || batches.length === 0) return <div className="view-content"><Panel title={tab} note="Mode simulasi nonaktif"><div className="feature-empty">Data mesin langsung tidak terhubung. Aktifkan SIMULASI di bilah atas untuk menjelajah delapan siklus contoh dan mencoba QC tanpa menyimpan catatan.</div></Panel></div>;
  const hottestZone = zones.reduce((a, b) => (b.temperature >= a.temperature ? b : a));
  const coldestZone = zones.reduce((a, b) => (b.temperature <= a.temperature ? b : a));
  const spread = hottestZone.temperature - coldestZone.temperature;
  const cycle = cycles.find((item) => item.id === selectedCycle) ?? cycles[0];
  const detailOf = (id: string) => cycleDetails.find((item) => item.cycleId === id) ?? cycles[0].detail;
  const cycleOf = (id: string) => cycles.find((item) => item.id === id)!;
  const inputKg = (id: string) => detailOf(id).inputs.reduce((sum, item) => sum + item.inputKg, 0);
  const totalEnergy = cycles.reduce((sum, item) => sum + item.energyKwh, 0);
  const detail = detailOf(cycle.id);
  const quality = qc[cycle.id] ?? cycle.quality;
  const counts = ["Lolos", "Tahan", "Tolak"].map((status) => cycles.filter((item) => (qc[item.id] ?? item.quality).startsWith(status)).length);
  const filtered = cycles.filter((item) => filter === "Semua" || (qc[item.id] ?? item.quality).startsWith(filter));
  const batch = batches.find((item) => item.id === batchId) ?? batches[0];
  const summary = batchSummaries.find((item) => item.batchId === batch.id)!;
  const qcPassed = (id: string) => (qc[id] ?? cycleOf(id).quality).startsWith("Lolos");
  const batchQcPassed = (id: string) => batches.find((item) => item.id === id)!.cycleIds.every(qcPassed);
  const batchReady = batchQcPassed(batch.id) && summary.goodMassKg !== null;
  const batchCycles = batch.cycleIds.map(cycleOf);
  const lotIds = [...new Set(batchCycles.flatMap((item) => detailOf(item.id).inputs.map((input) => input.lotId)))];
  const phases: EnergyPhases = { heatingKwh: 0, holdingKwh: 0, coolingKwh: 0, idleKwh: 0 };
  for (const row of cycleDetails) for (const key of keys) phases[key] += row.energyPhases[key];
  const download = () => {
    const quote = (v: string | number | null) => `"${String(v ?? "").replaceAll('"', '""')}"`;
    const header = ["sumber", "siklus", "batch", "material", "qc_contoh", "input_kg", "massa_baik_kg", "energi_kwh", ...keys, "sec_batch_kwh_per_kg"];
    const rows = cycles.map((item) => {
      const related = batches.find((b) => b.cycleIds.includes(item.id));
      const sec = related && batchQcPassed(related.id) ? batchSummaries.find((s) => s.batchId === related.id)?.secKwhPerKg ?? null : null;
      return ["SIMULASI - bukan data mesin", item.id, related?.id ?? "", item.materialLabel, qc[item.id] ?? item.quality, inputKg(item.id), qcPassed(item.id) ? item.massKg : null, item.energyKwh, ...keys.map((key) => detailOf(item.id).energyPhases[key]), sec].map(quote).join(",");
    });
    const url = URL.createObjectURL(new Blob(["\uFEFF", header.join(","), "\n", rows.join("\n")], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "kalora-simulasi-siklus.csv"; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const cycleContent = <div className="view-content">
    <div className="sim-work-grid"><Panel title="Daftar siklus" note={`${filtered.length} dari ${cycles.length} siklus SIMULASI · pilih baris`}><div className="sim-filter" role="group" aria-label="Filter hasil QC simulasi">{["Semua", "Lolos", "Tahan", "Tolak"].map((item) => <button type="button" key={item} className={`feature-choice ${filter === item ? "active" : ""}`} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item} {item === "Semua" ? cycles.length : counts[["Lolos", "Tahan", "Tolak"].indexOf(item)]}</button>)}</div><div className="sim-cycle-list">{filtered.map((item) => <button type="button" key={item.id} className={`sim-cycle-item ${cycle.id === item.id ? "selected" : ""}`} aria-pressed={cycle.id === item.id} onClick={() => { onCycleChange(item.id); setPending(null); setFeedback(""); }}><span><strong>{item.id}</strong><small>{item.materialLabel} · {item.phase}</small></span><span className="sim-cycle-end"><strong>{fmt(item.energyKwh)} kWh</strong><Status value={qc[item.id] ?? item.quality} /></span></button>)}{filtered.length === 0 && <p className="feature-empty">Tidak ada hasil {filter.toLowerCase()} dalam contoh. Pilih Semua untuk kembali.</p>}</div></Panel><Panel title={`${cycle.id} · rincian`} note="SIMULASI · bukan catatan mesin"><div className="sim-inline-status"><Status value={quality} /><span>{detail.qcNote}</span></div><Rows items={[{ label: "Mesin konsep", value: detail.equipmentId }, { label: "Material", value: cycle.materialLabel }, { label: "Fase", value: cycle.phase }, { label: "Input bahan", value: `${fmt(inputKg(cycle.id))} kg` }, { label: "Massa baik", value: cycle.massKg === null ? "Tidak dicatat, bukan 0 kg" : `${fmt(cycle.massKg)} kg contoh` }, { label: "Pendinginan", value: `${detail.cooling.mode} · ${detail.cooling.status}` }, { label: "Energi", value: `${fmt(cycle.energyKwh)} kWh` }]} /><Notice>{detail.cooling.note} Massa contoh bukan yield terverifikasi.</Notice><div className="feature-actions"><button type="button" className="feature-button" onClick={() => document.getElementById("catat-hasil")?.scrollIntoView({ block: "start", behavior: "smooth" })}>Catat QC contoh</button><button type="button" className="feature-choice" onClick={() => onGo("production", "Batch & Bahan")}>Telusuri batch</button></div></Panel></div>
    <div className="sim-work-grid"><Panel title="Masukan material" note={`SIMULASI · ${cycle.id} · lot tidak terlacak fisik`}><Table headers={["Lot", "Polimer", "Porsi", "Massa"]} rows={detail.inputs.map((input) => [input.lotId, input.polymer, `${fmt(input.sharePercent, 0)}%`, `${fmt(input.inputKg)} kg`])} /></Panel><Panel title="Alokasi energi fase" note={`SIMULASI · ${cycle.id} · bukan kanal meter`}><PhaseBar phases={detail.energyPhases} total={energyByPhase(detail.energyPhases)} /><Notice>Jumlah fase {fmt(energyByPhase(detail.energyPhases))} kWh; total siklus {fmt(cycle.energyKwh)} kWh.</Notice></Panel></div>
    <Trend cycle={cycle} />
  </div>;

  const qcContent = <div className="view-content feature-columns"><Panel title={`Keputusan QC · ${cycle.id}`} note="SIMULASI · hanya di memori halaman"><div className="sim-inline-status"><Status value={quality} /><span>{cycle.materialLabel} · {fmt(cycle.energyKwh)} kWh</span></div><Notice>Pilih hasil, lalu konfirmasi. Alasan opsional. Perubahan terlihat pada daftar dan batch.</Notice><div className="feature-actions">{["Lolos", "Tahan", "Tolak"].map((outcome) => <button type="button" key={outcome} className="feature-button" onClick={() => { setPending({ id: cycle.id, outcome }); setReason(""); setFeedback(""); }}>{outcome}</button>)}</div>{pending?.id === cycle.id && <div className="feature-confirm"><label htmlFor="qc-reason">Konfirmasi {pending.outcome} untuk {pending.id} (SIMULASI)</label><input id="qc-reason" className="sim-input" value={reason} maxLength={120} placeholder="Alasan opsional" onChange={(event) => setReason(event.target.value)} /><button type="button" className="feature-button" onClick={() => { onQc(pending.id, reason.trim() ? `${pending.outcome}: ${reason.trim()}` : pending.outcome); setFeedback(`QC ${pending.outcome} untuk ${pending.id} diperbarui di memori halaman.`); setPending(null); setReason(""); }}>Konfirmasi contoh</button><button type="button" className="feature-choice" onClick={() => setPending(null)}>Batal</button></div>}{feedback && <p className="sim-feedback" role="status">{feedback}</p>}<Notice>Tidak ada QR, audit, otorisasi, atau putusan keselamatan otomatis. Inspeksi fisik mengikuti SOP.</Notice></Panel><Panel title="Distribusi QC" note="SIMULASI · berubah mengikuti input di halaman"><div className="sim-counts">{["Lolos", "Tahan", "Tolak"].map((status, i) => <div key={status}><span>{status}</span><strong>{counts[i]}</strong></div>)}</div><div className="feature-actions"><button type="button" className="feature-choice" onClick={() => document.getElementById("siklus-qc")?.scrollIntoView({ block: "start", behavior: "smooth" })}>Kembali ke daftar</button></div></Panel></div>;

  const batchContent = <div className="view-content"><Panel title="Pilih batch contoh" note="SIMULASI · bukan identitas produksi"><div className="sim-batch-tabs" role="group" aria-label="Pilih batch simulasi">{batches.map((item) => <button type="button" key={item.id} className={`feature-choice ${item.id === batch.id ? "active" : ""}`} aria-pressed={item.id === batch.id} onClick={() => setBatchId(item.id)}>{item.id}<small>{batchSummaries.find((row) => row.batchId === item.id)!.missingGoodMassCount ? "Massa belum lengkap" : batchQcPassed(item.id) ? "Massa & QC lengkap" : "QC perlu ditinjau"}</small></button>)}</div></Panel>
    <div className="sim-work-grid"><Panel title={`${batch.id} · jejak contoh`} note="SIMULASI · pratinjau, bukan paspor diterbitkan">
      <div className="mt-3 flex flex-col gap-3">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-3">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-[var(--muted)]">Lot bahan masuk ({lotIds.join(" + ")})</span>
            <strong>{fmt(summary.inputKg)} kg</strong>
          </div>
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--track)]">
            {lotIds.map((id, idx) => (
              <div
                key={id}
                className={idx === 0 ? "h-full bg-[var(--accent)]" : "h-full bg-[var(--amber)]"}
                style={{ width: `${100 / Math.max(lotIds.length, 1)}%` }}
              />
            ))}
          </div>
        </div>
        <div className="grid gap-2">
          {batchCycles.map((item) => {
            const cycleQc = qc[item.id] ?? item.quality;
            const coolingStatus = detailOf(item.id).cooling.status;
            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--platen-frame)] px-3 py-2 text-xs"
              >
                <div>
                  <strong className="font-semibold">{item.id}</strong>
                  <span className="ml-2 text-[var(--muted)]">{item.materialLabel}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full border border-[var(--line)] bg-[var(--surface-solid)] px-2.5 py-0.5 text-[11px] text-[var(--muted)]">
                    {coolingStatus}
                  </span>
                  <Status value={cycleQc} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <Notice>Tanpa QR, pengesahan, atau paspor produk. Regrind belum memiliki lot, massa balik, atau validasi mutu; input bukan bukti kandungan daur ulang.</Notice>
    </Panel><Panel title="Neraca batch" note={`SIMULASI · ${batch.id}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-[var(--muted)]">
          SEC batch:{" "}
          <strong className="text-[var(--foreground)]">
            {!batchReady
              ? "Belum dihitung (QC/massa belum lengkap)"
              : `${fmt(summary.secKwhPerKg!, 2)} kWh/kg contoh`}
          </strong>
        </span>
        <span className={`status-tag ${batchReady ? "status-good" : "status-warning"}`}>
          {!batchQcPassed(batch.id)
            ? "QC belum lolos"
            : summary.goodMassKg === null
              ? `${summary.missingGoodMassCount} siklus tanpa massa`
              : `Yield ${fmt((summary.goodMassKg / Math.max(summary.inputKg, 1)) * 100, 0)}%`}
        </span>
      </div>
      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={[
              {
                name: "Bahan masuk",
                value: Number(summary.inputKg.toFixed(1)),
                unit: "kg",
              },
              {
                name: "Massa baik",
                value:
                  batchQcPassed(batch.id) && summary.goodMassKg !== null
                    ? Number(summary.goodMassKg.toFixed(1))
                    : 0,
                unit: "kg",
              },
              {
                name: "Energi",
                value: Number(summary.energyKwh.toFixed(1)),
                unit: "kWh",
              },
              {
                name: "Emisi demo",
                value: Number(summary.demoEmissionsKg.toFixed(2)),
                unit: "kg CO₂e",
              },
            ]}
            layout="vertical"
            margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
          >
            <XAxis
              type="number"
              tick={{ fontSize: 11, fill: "var(--chart-tick)" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={92}
              tick={{ fontSize: 11, fill: "var(--chart-tick)" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              formatter={(value, _name, item) => [
                `${fmt(Number(value), item?.payload?.unit === "kg CO₂e" ? 2 : 1)} ${item?.payload?.unit ?? ""}`,
                "Nilai",
              ]}
              contentStyle={{
                background: "var(--surface-solid)",
                border: "1px solid var(--line)",
                borderRadius: "10px",
                fontSize: "12px",
              }}
            />
            <Bar dataKey="value" radius={[0, 8, 8, 0]} barSize={20}>
              {[
                "var(--track-fill)",
                "var(--accent)",
                "var(--amber)",
                "var(--zone-cold-line)",
              ].map((color, idx) => (
                <Cell key={idx} fill={color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <Notice>Faktor asumsi {fmt(demoEmissionFactor.kgCo2ePerKwh)} kg CO₂e/kWh tanpa sumber wilayah atau periode. Bukan laporan resmi.</Notice>
    </Panel></div>
    <div className="sim-work-grid"><Panel title="Lot bahan skenario" note="SIMULASI · asal bukan bukti rantai pasok"><Table headers={["Lot", "Polimer", "Asal skenario"]} rows={lotIds.map((id) => { const lot = materialLots.find((item) => item.id === id)!; return [lot.id, lot.polymer, lot.provenance]; })} /><Notice>Lot simulasi tidak terlacak secara fisik.</Notice></Panel><Bars title={`Energi per siklus ${batch.id}`} labels={batchCycles.map((item) => item.id)} values={batchCycles.map((item) => item.energyKwh)} unit="kWh" /></div>
    <Panel title="Rincian batch" note="SIMULASI · pilih siklus untuk rincian"><Table headers={["Siklus", "Input", "Massa baik", "Energi", "QC"]} rows={batchCycles.map((item) => [<button type="button" key={item.id} className="sim-text-button" onClick={() => { onCycleChange(item.id); onGo("production", "Siklus & QC"); }}>{item.id}</button>, `${fmt(inputKg(item.id))} kg`, !qcPassed(item.id) ? "QC belum lolos" : item.massKg === null ? "Tidak dicatat" : `${fmt(item.massKg)} kg`, `${fmt(item.energyKwh)} kWh`, <Status key={item.id} value={qc[item.id] ?? item.quality} />])} /></Panel></div>;

  const recoContent = <div className="view-content"><div className="sim-work-grid"><Panel title="Perbandingan zona" note="SIMULASI · sensor tepi skematis, bukan suhu inti"><p className="finding-line">Z{coldestZone.id} ({fmt(coldestZone.temperature, 0)} °C) berada {fmt(spread, 0)} °C di bawah Z{hottestZone.id} ({fmt(hottestZone.temperature, 0)} °C).</p><Rows items={[{ label: "Zona terdingin", value: `Z${coldestZone.id} · ${coldestZone.position}` }, { label: "Zona terpanas", value: `Z${hottestZone.id} · ${hottestZone.position}` }, { label: "Ambang tervalidasi", value: "Tidak tersedia" }]} /><Notice>Periksa sensor dan benda kerja sesuai SOP. Tidak mendiagnosis heater, memerintah perubahan setelan, atau menjamin keselamatan.</Notice><div className="feature-actions"><button type="button" className="feature-button" onClick={() => onGo("analysis", "Peta suhu")}>Periksa peta suhu</button></div></Panel><Bars title="Bacaan zona skematis" labels={zones.map((z) => `Z${z.id}`)} values={zones.map((z) => z.temperature)} unit="°C" /></div><Panel title="Batas bukti" note="SIMULASI · tidak terkalibrasi"><Rows items={[{ label: "Suhu inti", value: "Tidak diukur" }, { label: "Cap waktu dan kualitas baca", value: "Tidak tersedia" }, { label: "Letak probe fisik", value: "Belum diverifikasi" }, { label: "Aturan proses", value: "Belum divalidasi per mesin/material" }]} /></Panel></div>;

  const energyContent = <div className="view-content"><div className="energy-summary"><div><span>Total {cycles.length} siklus SIMULASI</span><strong>{fmt(totalEnergy)} <small>kWh</small></strong></div><div><span>Rata-rata per siklus SIMULASI</span><strong>{fmt(totalEnergy / cycles.length, 2)} <small>kWh</small></strong></div><div><span>Emisi demonstrasi, bukan resmi</span><strong>{fmt(demoEmissionsKg(totalEnergy), 2)} <small>kg CO₂e</small></strong></div></div><div className="sim-work-grid"><Bars title="Energi per siklus" labels={cycles.map((item) => item.id)} values={cycles.map((item) => item.energyKwh)} unit="kWh" /><Panel title="Energi menurut fase" note="SIMULASI · alokasi skenario, bukan kanal meter"><PhaseBar phases={phases} total={totalEnergy} /><Notice>Total alokasi {fmt(energyByPhase(phases))} kWh dari riwayat telemetri.</Notice></Panel></div><div className="sim-work-grid"><Panel title="SEC per batch" note="SIMULASI · hanya penyebut lengkap"><Table headers={["Batch", "Energi", "Massa baik", "SEC"]} rows={batchSummaries.map((item) => [item.batchId, `${fmt(item.energyKwh)} kWh`, !batchQcPassed(item.batchId) ? "QC belum lolos" : item.goodMassKg === null ? `${item.missingGoodMassCount} massa hilang` : `${fmt(item.goodMassKg)} kg`, !batchQcPassed(item.batchId) || item.secKwhPerKg === null ? "Tidak dihitung" : `${fmt(item.secKwhPerKg, 2)} kWh/kg`])} /><Notice>Massa parsial atau QC belum lolos bukan penyebut batch.</Notice></Panel><Panel title="Dasar ekspor" note="SIMULASI · CSV siklus, QC sementara"><Rows items={[{ label: "Faktor emisi demonstrasi", value: `${fmt(demoEmissionFactor.kgCo2ePerKwh)} kg CO₂e/kWh` }, { label: "Basis", value: demoEmissionFactor.basis }, { label: "Status", value: demoEmissionFactor.status }, { label: "Baris CSV", value: String(cycles.length) }]} /><Notice>CSV bukan laporan terverifikasi. Massa dan SEC tidak lengkap dibiarkan kosong, bukan nol.</Notice><div className="feature-actions"><button type="button" className="feature-button" onClick={download}>Unduh CSV SIMULASI</button></div></Panel></div></div>;

  const settingsContent = <div className="view-content"><div className="sim-work-grid"><Panel title="Inventaris mesin konsep" note="SIMULASI · bukan koneksi mesin"><Rows items={[...equipment.map((item) => ({ label: `${item.id} · ${item.label}`, value: item.status })), { label: "Peta sensor", value: equipment[0].sensorPlacement }, { label: "Kalibrasi", value: equipment[0].calibration }, { label: "Gateway / telemetri", value: "Tidak terhubung" }]} /><Notice>Antarmuka tidak membaca atau mengendalikan press.</Notice></Panel><Panel title="Sensor pada skema" note="SIMULASI · bukan posisi probe fisik"><Table headers={["ID", "Zona", "Status"]} rows={sensors.map((item) => [item.id, `Z${item.zoneId}`, item.status])} /><Notice>{sensors[0].placement}; tidak ada kalibrasi.</Notice></Panel></div><div className="sim-work-grid"><Panel title="Akses · PREVIEW" note="Bukan autentikasi"><Rows items={[{ label: "Peran & organisasi", value: "Belum diimplementasi" }, { label: "Pengesahan QC", value: "Tidak tersedia; hanya memori" }, { label: "Audit perubahan", value: "Tidak tersedia" }]} /><Notice>Tidak ada login atau pembatasan akses nyata.</Notice></Panel><Panel title="Eksperimen · PREVIEW" note="Bukan pelatihan model atau kontrol otomatis"><Rows items={[{ label: "Dataset hot-press tervalidasi", value: "Tidak tersedia" }, { label: "Aturan material/mesin", value: "Tidak dikalibrasi" }, { label: "Faktor emisi resmi", value: "Tidak tersedia" }]} /><Notice>Tanpa klaim akurasi anomali, keselamatan, atau kelayakan produksi. Operasi mengikuti SOP.</Notice></Panel></div></div>;
  if (section === "production" && tab === "Batch & Bahan") return <div key="prod-batch" className="page-sections"><section id="batch-bahan" className="content-section"><div className="content-heading"><h1>Batch & Bahan</h1><p>SIMULASI · jejak bahan dan batas perhitungan tiap batch contoh.</p></div>{batchContent}</section></div>;
  if (section === "production") return <div key="prod-siklus" className="page-sections"><section id="siklus-qc" className="content-section"><div className="content-heading"><h1>Siklus & QC</h1><p>SIMULASI · pilih siklus, lalu periksa proses.</p></div>{cycleContent}</section><section id="catat-hasil" className="content-section"><div className="content-heading"><h2>Catat hasil QC</h2><p>SIMULASI · keputusan sementara untuk siklus terpilih, hanya di memori halaman.</p></div>{qcContent}</section></div>;
  if (section === "analysis" && tab === "Rekomendasi") return <div key="analysis-reco" className="page-sections"><section id="rekomendasi" className="content-section"><div className="content-heading"><h1>Rekomendasi</h1><p>SIMULASI · interpretasi bukti tanpa diagnosis.</p></div>{recoContent}</section></div>;
  if (section === "analysis" && tab === "Energi & laporan") return <div key="analysis-energy" className="page-sections"><section id="energi-laporan" className="content-section"><div className="content-heading"><h1>Energi & laporan</h1><p>SIMULASI · turunan delapan siklus contoh.</p></div>{energyContent}</section></div>;
  if (section === "analysis") return null;
  return settingsContent;
}
