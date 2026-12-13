"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { Workspaces, sections, type Section } from "./workspaces";
import { useTelemetry } from "../../hooks/useTelemetry";
import type { CompletedCycle, DemoDataset, DemoZone } from "@/lib/telemetry-history";
import { TelemetryHeatmapGrid } from "./p0/TelemetryHeatmapGrid";
import { PowerMetricsChart } from "./p0/PowerMetricsChart";
import { GatewayHealthCard } from "./p0/GatewayHealthCard";
import { ContextGraphLineage } from "./p0/ContextGraphLineage";
import { AuditLogVisualizer } from "./p0/AuditLogVisualizer";
import { FeedstockBatchModal } from "./p0/FeedstockBatchModal";
import { AiAdvisorPanel } from "./p0/AiAdvisorPanel";
import { LoginScreen } from "@/components/auth/LoginScreen";
import { logoutKalora, restoreSession, type AuthSession } from "@/lib/auth";

type View = Section;
type OutlineTransfer = { from: View; to: View; distance: number };
// Schematic zones always come from the newest completed cycle; the demo toggle only hides history.
function zoneMetrics(zones: DemoZone[]) {
  if (zones.length === 0) {
    const empty = { id: 1, temperature: 0, position: "" };
    return { hottestZone: empty, coldestZone: empty, hottest: 0, delta: 0 };
  }
  const hottestZone = zones.reduce((a, b) => (b.temperature >= a.temperature ? b : a));
  const coldestZone = zones.reduce((a, b) => (b.temperature <= a.temperature ? b : a));
  return { hottestZone, coldestZone, hottest: hottestZone.temperature, delta: hottestZone.temperature - coldestZone.temperature };
}
// Suhu dari telemetri berupa float; satu desimal cukup dan menghindari sisa pembulatan.
const t1 = (value: number) => String(Math.round(value * 10) / 10).replace(".", ",");
const pagePurpose: Record<View, string> = {
  overview: "Pantau contoh pembacaan suhu, energi, dan QC dalam satu tampilan.",
  production: "Pilih siklus dan catat QC, atau telusuri batch beserta bahannya.",
  analysis: "Bandingkan zona suhu, periksa bukti, dan telusuri perhitungan energi.",
  telemetry: "Pantau akuisisi zona, daya L1–L3, dan kesehatan gateway.",
  settings: "Tinjau contoh mesin, sensor, dan batas akses prototipe.",
};
// Each production sub-page has its own job, so the header text follows the sub-menu, not only the section.
const tabPurpose: Record<string, string> = {
  "Siklus & QC": "Pilih siklus contoh, periksa proses, lalu catat keputusan QC.",
  "Batch & Bahan": "Telusuri lot bahan, siklus, dan neraca tiap batch contoh.",
  "Peta suhu": "Bandingkan zona suhu dari siklus contoh, tanpa klaim kalibrasi.",
  "Rekomendasi": "Interpretasi bukti contoh; bukan diagnosis otomatis.",
  "Energi & laporan": "Telusuri energi per siklus, per fase, dan batas perhitungannya.",
};
// Every sub-page starts at the top of its own content.
const scrollFor = () => window.scrollTo({ top: 0, behavior: "instant" });

const Platen3D = dynamic(() => import("./platen-3d").then((module) => module.Platen3D), { ssr: false, loading: () => <div className="chart-empty">Memuat model 3D...</div> });

function Icon({ name, size = 19 }: { name: "overview" | "platen" | "arrow" | "menu" | "close" | "sun" | "moon" | "energy" | "signal" | "settings"; size?: number }) {
  const paths = {
    overview: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    platen: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M12 3v18M3 12h18" /></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    close: <path d="M5 5l14 14M19 5 5 19" />,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
    moon: <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z" />,
    energy: <><path d="m13 2-9 11h7l-1 9 10-12h-7l0-8Z" /></>,
    signal: <><path d="M3 16h3.4l2.3-8 3.5 12 2.6-9.2 1.8 5.2H21" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2" /></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function Brand({ compact = false }: { compact?: boolean }) {
  return <span className="brand"><Image src="/kalora-mark.svg" alt="" width={compact ? 32 : 38} height={compact ? 32 : 38} loading="eager" /><span className="brand-name">kalora<span className="brand-period">.</span></span></span>;
}

function Sidebar({ view, tab, onChange, onSub, transfer, open, onClose }: {
  view: View; tab: string; onChange: (view: View, animate: boolean) => void; onSub: (section: View, tab: string) => void;
  transfer: OutlineTransfer | null; open: boolean; onClose: () => void;
}) {
  const items: { id: View; label: string; icon: "overview" | "platen" | "energy" | "signal" | "settings"; subs: string[] }[] = [
    { id: "overview", label: "Beranda", icon: "overview", subs: [] },
    { id: "production", label: "Produksi", icon: "platen", subs: [...sections.production.tabs] },
    { id: "analysis", label: "Analisis", icon: "energy", subs: [...sections.analysis.tabs] },
    { id: "telemetry", label: "Telemetri", icon: "signal", subs: [] },
    { id: "settings", label: "Pengaturan", icon: "settings", subs: [] },
  ];
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  // Menus only carry sub-pages on sections that have them; elsewhere the dropdown stays hidden.
  const canExpand = sections[view].tabs.length > 1;
  return <>
    {open && <button className="nav-scrim" aria-label="Tutup navigasi" onClick={onClose} />}
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`} aria-label="Navigasi utama">
      <div className="sidebar-top"><Brand compact /><button className="mobile-close icon-button" aria-label="Tutup navigasi" onClick={onClose}><Icon name="close" /></button></div>
      <div className="rail-caption">Workspace</div>
      <nav className="side-nav" aria-label="Halaman dashboard">
        {items.map((item) => (
          <div className="nav-group" key={item.id}>
            <button
              type="button"
              title={item.label}
              aria-label={item.label}
              data-view={item.id}
              className={`nav-item ${view === item.id ? "selected" : ""} ${transfer?.from === item.id ? "departing" : ""} ${transfer?.to === item.id ? "arriving" : ""}`}
              aria-current={view === item.id ? "page" : undefined}
              aria-expanded={item.subs.length > 0 ? Boolean(expanded[item.id]) : undefined}
              aria-controls={item.subs.length > 0 ? `nav-sub-${item.id}` : undefined}
              onClick={(event) => {
                // One click both navigates and reveals the sub-pages, so the dropdown never needs a second click.
                if (item.subs.length > 0) setExpanded((previous) => {
                  const next: Record<string, boolean> = {};
                  for (const key of Object.keys(previous)) next[key] = false;
                  next[item.id] = view === item.id ? !previous[item.id] : true;
                  return next;
                });
                onChange(item.id, event.detail > 0);
              }}
            >
              <Icon name={item.icon} />
              <span className="nav-label">{item.label}</span>
              {item.subs.length > 0 && <span className={`nav-chevron ${expanded[item.id] ? "open" : ""}`} aria-hidden="true" />}
              {transfer?.from === item.id && (
                <span className="border-fragments" style={{ "--travel": `${transfer.distance}px`, "--half-travel": `${transfer.distance / 2}px` } as CSSProperties} aria-hidden="true">
                  {Array.from({ length: 12 }, (_, index) => <span key={index} />)}
                </span>
              )}
              {transfer?.to === item.id && (
                <svg className="border-assembly" viewBox="0 0 200 50" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M35 1 H196 Q199 1 199 4 V15 A34 34 0 0 1 165 49 H4 Q1 49 1 46 V35 A34 34 0 0 1 35 1 Z" pathLength="100" />
                </svg>
              )}
            </button>
            {item.subs.length > 0 && canExpand && expanded[item.id] && <div className="nav-sub" id={`nav-sub-${item.id}`}>
              {item.subs.map((sub) => {
                const active = view === item.id && tab === sub;
                return <button
                  key={sub}
                  type="button"
                  className={`nav-subitem ${active ? "selected" : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={() => onSub(item.id, sub)}
                ><span className="nav-sub-label">{sub}</span></button>;
              })}
            </div>}
          </div>
        ))}
      </nav>
    </aside>
  </>;
}

function StatusTag({ children, tone }: { children: React.ReactNode; tone: "warning" | "good" | "hold" | "neutral" }) {
  return <span className={`status-tag status-${tone}`}>{children}</span>;
}

function PlatenMap({ zones, coldestZone, selected, onSelect, demo, large = false, windZone }: { zones: DemoZone[]; coldestZone: DemoZone; selected?: number; onSelect?: (zone: number, pointer: boolean) => void; demo: boolean; large?: boolean; windZone?: number | null }) {
  return <div className={`platen-shell ${large ? "platen-large" : ""} ${demo ? "" : "platen-empty"}`}>
    <div className="platen-header"><span>Platen atas · 4 zona</span><span className="platen-orientation">Sisi operator ↓</span></div>
    <div className="platen-grid" role="group" aria-label="Peta suhu empat zona">
      {zones.map((zone) => {
        const body = <><span className="zone-number">Z{zone.id}</span><strong>{demo ? `${t1(zone.temperature)}°` : "–"}</strong><span className="zone-position">{zone.position}</span></>;
        const className = `zone ${demo && zone.id === coldestZone.id ? "zone-cold" : ""} ${selected === zone.id ? "zone-selected" : ""}`;
        return onSelect ? <button key={zone.id} type="button" className={className} aria-pressed={selected === zone.id} aria-label={`Zona ${zone.id}, ${zone.position}${demo ? `, ${zone.temperature} derajat Celsius` : ", belum ada data"}`} onClick={(event) => onSelect(zone.id, event.detail > 0)}>{body}</button> : <div key={zone.id} className={className}>{body}</div>;
      })}
      {windZone != null && <div className="map-wind" data-zone={windZone} aria-hidden="true">{Array.from({ length: 5 }, (_, index) => <i key={index} />)}</div>}
    </div>
    <div className="platen-footer"><span>Sensor tepi platen</span><span>{demo ? `Z${coldestZone.id} · titik terdingin` : "Menunggu sensor"}</span></div>
  </div>;
}

function ThermalChart({ demo, readings, cycleId }: { demo: boolean; readings: number[]; cycleId: string }) {
  const points = readings.map((value, index) => `${52 + index * 69},${192 - (value / 200) * 160}`).join(" ");
  return <section className="panel chart-panel" aria-labelledby="thermal-title"><div className="section-head"><div><h2 id="thermal-title">Perubahan suhu zona 3</h2><p>{demo ? "Delapan sampel berurutan, tanpa cap waktu" : "Menunggu data sensor"}</p></div><span className="section-meta">{demo ? `Simulasi ${cycleId}` : "Belum ada siklus"}</span></div>
    {demo ? <div className="chart-wrap"><svg className="thermal-chart" viewBox="0 0 560 245" role="img" aria-label="Grafik simulasi suhu zona 3 naik dari 38 hingga 170 derajat Celsius dalam delapan sampel berurutan">
      {[0, 50, 100, 150, 200].map((tick) => <g key={tick}><line x1="52" y1={192 - tick / 200 * 160} x2="535" y2={192 - tick / 200 * 160} className="chart-grid" /><text x="39" y={196 - tick / 200 * 160} textAnchor="end" className="chart-tick">{tick}°</text></g>)}
      <polyline points={points} fill="none" className="chart-line" /><circle cx="535" cy={192 - (readings.at(-1)! / 200) * 160} r="4" className="chart-end" />
      {[0, 2, 4, 6, 7].map((sample) => <text key={sample} x={52 + (sample / 7) * 483} y="224" textAnchor={sample === 0 ? "start" : sample === 7 ? "end" : "middle"} className="chart-tick">S{sample + 1}</text>)}
    </svg><div className="thermal-readout"><div><span>Sampel pertama</span><strong>{readings[0]} °C</strong></div><div><span>Sampel terakhir</span><strong>{readings.at(-1)} °C</strong></div><div><span>Jumlah sampel</span><strong>{readings.length}</strong></div></div></div> : <div className="chart-empty"><span>Belum ada pembacaan suhu.</span><small>Hubungkan gateway untuk menampilkan kurva per siklus.</small></div>}
  </section>;
}

function EnergyChart({ demo, qc, cycles, activeCycleId, energyScale }: { demo: boolean; qc: Record<string, string>; cycles: CompletedCycle[]; activeCycleId: string; energyScale: number }) {
  return <section className="panel energy-panel" aria-labelledby="energy-title">
    <div className="section-head"><div><h2 id="energy-title">Energi per siklus</h2><p>{demo ? `${cycles.length} siklus simulasi · kWh` : "Menunggu data meter"}</p></div><span className="section-meta">{demo ? `0–${energyScale} kWh` : "Belum ada siklus"}</span></div>
    {demo ? <div className="energy-bars">
      {cycles.map((cycle) => <div className="energy-row" key={cycle.id}>
        <span className="energy-id">{cycle.id}<small>{cycle.materialLabel}</small></span>
        <div className="energy-track" role="meter" aria-label={`Energi ${cycle.id}`} aria-valuemin={0} aria-valuemax={energyScale} aria-valuenow={cycle.energyKwh}><span className={cycle.id === activeCycleId ? "energy-current" : ""} style={{ width: `${cycle.energyKwh / energyScale * 100}%` }} /></div>
        <strong>{cycle.energyKwh.toFixed(1).replace(".", ",")}</strong>
        <StatusTag tone={(qc[cycle.id] ?? cycle.quality).startsWith("Lolos") ? "good" : "hold"}>{(qc[cycle.id] ?? cycle.quality).split(":")[0]}</StatusTag>
      </div>)}
    </div> : <div className="chart-empty"><span>Belum ada riwayat energi.</span><small>Data muncul setelah meter dan gateway terhubung.</small></div>}
  </section>;
}

function ZoneSpreadChart({ demo, selected, zones, hottest, delta }: { demo: boolean; selected: number; zones: DemoZone[]; hottest: number; delta: number }) {
  const scale = Math.max(delta, 1);
  return <section className="panel spread-panel" aria-labelledby="spread-title">
    <div className="section-head"><div><h2 id="spread-title">Selisih antar zona</h2><p>Dibanding zona terpanas · °C</p></div><span className="section-meta">{demo ? `0–${t1(delta)} °C` : "Belum ada data"}</span></div>
    {demo ? <div className="spread-bars">
      {zones.map((zone) => <div className={`spread-row ${selected === zone.id ? "spread-selected" : ""}`} key={zone.id}>
        <span>Z{zone.id}</span>
        <div className="spread-track" role="meter" aria-label={`Selisih zona ${zone.id} dari zona terpanas`} aria-valuemin={0} aria-valuemax={scale} aria-valuenow={hottest - zone.temperature}><span style={{ width: `${(hottest - zone.temperature) / scale * 100}%` }} /></div>
        <strong>{t1(hottest - zone.temperature)}°</strong>
      </div>)}
    </div> : <div className="chart-empty"><span>Belum ada perbandingan zona.</span><small>Hubungkan sensor platen untuk melihat sebaran suhu.</small></div>}
  </section>;
}

function Overview({ demo, data, coldestZone, hottestZone, hottest, delta, activeCycle, energyScale, readings, navigate, onZoneSelect, qc }: {
  demo: boolean; data: DemoDataset; coldestZone: DemoZone; hottestZone: DemoZone; hottest: number; delta: number;
  activeCycle: CompletedCycle | null; energyScale: number; readings: number[];
  navigate: (view: View, tab: string) => void; onZoneSelect: (zone: number, pointer: boolean) => void; qc: Record<string, string>;
}) {
  const { cycles, batches, batchSummaries, demoEmissionFactor, zones } = data;
  const currentQc = activeCycle ? qc[activeCycle.id] ?? activeCycle.quality : "";
  const completeBatch = batchSummaries.find((summary) => summary.secKwhPerKg !== null && batches.find((batch) => batch.id === summary.batchId)?.cycleIds.every((id) => {
    const cycle = cycles.find((row) => row.id === id);
    return cycle && (qc[id] ?? cycle.quality).startsWith("Lolos");
  }));
  return (
    <div className="view-content control-view" key={`overview-${demo}`}>
      <div className="control-top">
        <section className="panel overview-map" aria-labelledby="map-title">
          <div className="section-head"><div><h2 id="map-title">Peta panas platen</h2><p>Sentuh zona untuk melihat detail</p></div><span className="section-meta">{demo ? "4 sensor · °C" : "Menunggu sensor"}</span></div>
          <PlatenMap zones={zones} coldestZone={coldestZone} demo={demo} selected={demo ? coldestZone.id : undefined} onSelect={onZoneSelect} />
          {demo && <div className="map-key"><span><i className="key-normal" />Zona lain</span><span><i className="key-cold" />Perlu diperiksa</span></div>}
        </section>
        <section className="signal-panel" aria-labelledby="signal-title">
          <div className="signal-header"><span>{demo && activeCycle ? `${activeCycle.id} · ${activeCycle.materialLabel}` : "Belum ada siklus"}</span><StatusTag tone={!demo ? "neutral" : currentQc.startsWith("Lolos") ? "good" : "hold"}>{demo ? `QC: ${currentQc.split(":")[0]}` : "Offline"}</StatusTag></div>
          <h2 id="signal-title">{demo ? `Periksa zona ${coldestZone.id}` : "Menunggu mesin"}</h2>
          <p className="signal-summary">{demo ? "Selisih suhu pada contoh siklus. Verifikasi pembacaan sensor sesuai SOP sebelum keputusan QC." : "Hubungkan gateway dan sensor untuk menampilkan pembacaan."}</p>
          <div className="signal-value"><span>Selisih antar zona</span><strong>{demo ? `${t1(delta)}°C` : "—"}</strong>{!demo && <small>Belum ada pembacaan</small>}</div>
          {demo && <div className="signal-range" role="img" aria-label={`Rentang suhu ${coldestZone.temperature} sampai ${hottest} derajat Celsius`}><div className="signal-range-track"><i /><i /></div><div className="signal-range-labels"><span>{coldestZone.temperature}° · Z{coldestZone.id}</span><span>{hottest}° · Z{hottestZone.id}</span></div></div>}
          <div className="signal-meta"><div><span>Suhu sensor Z{coldestZone.id}</span><strong>{demo ? `${coldestZone.temperature} °C` : "—"}</strong></div><div><span>Energi contoh</span><strong>{demo && activeCycle ? `${activeCycle.energyKwh.toFixed(1).replace(".", ",")} kWh` : "—"}</strong></div></div>
          <button className="signal-action" type="button" onClick={() => navigate("production", "Siklus & QC")}>Lihat produksi <Icon name="arrow" size={18} /></button>
        </section>
      </div>
      <div className="control-charts">
        <ThermalChart demo={demo} readings={readings} cycleId={activeCycle?.id ?? "KLR-025"} />
        <EnergyChart demo={demo} qc={qc} cycles={cycles} activeCycleId={activeCycle?.id ?? ""} energyScale={energyScale} />
      </div>
      {demo && <section className="overview-facts" aria-label="Konteks data contoh"><div><span>Suhu tertinggi</span><strong>Z{hottestZone.id} · {t1(hottest)} °C</strong></div><div><span>Zona terdingin</span><strong>Z{coldestZone.id} · {t1(coldestZone.temperature)} °C</strong></div><div><span>QC pada {cycles.length} siklus contoh</span><strong>{cycles.filter((cycle) => (qc[cycle.id] ?? cycle.quality).startsWith("Lolos")).length} lolos · {cycles.filter((cycle) => (qc[cycle.id] ?? cycle.quality).startsWith("Tahan")).length} tahan · {cycles.filter((cycle) => (qc[cycle.id] ?? cycle.quality).startsWith("Tolak")).length} tolak</strong></div><div><span>Data yang ditinjau</span><strong>Energi, suhu, QC, material</strong></div></section>}
      {demo && <div className="feature-columns"><section className="panel feature-panel"><div className="section-head"><div><h2>Batch yang bisa ditelusuri</h2><p>{batches.length} batch contoh · tidak dipublikasikan</p></div></div><div className="feature-rows"><div className="feature-row"><span>Batch dengan massa lengkap & QC lolos</span><strong>{completeBatch ? completeBatch.batchId : "Tidak ada"}</strong></div><div className="feature-row"><span>Energi per kg hasil baik, batch tersebut</span><strong>{completeBatch?.secKwhPerKg != null ? `${completeBatch.secKwhPerKg.toLocaleString("id-ID", { maximumFractionDigits: 2 })} kWh/kg` : "Tidak dihitung"}</strong></div></div><button className="feature-button" onClick={() => navigate("production", "Batch & Bahan")}>Telusuri batch contoh</button></section><section className="panel feature-panel"><div className="section-head"><div><h2>Dampak energi</h2><p>Perhitungan ilustratif, bukan laporan resmi</p></div></div><div className="feature-rows"><div className="feature-row"><span>Total {cycles.length} siklus contoh</span><strong>{cycles.reduce((sum, cycle) => sum + cycle.energyKwh, 0).toLocaleString("id-ID", { maximumFractionDigits: 1 })} kWh</strong></div><div className="feature-row"><span>Faktor emisi ilustratif</span><strong>{demoEmissionFactor.kgCo2ePerKwh.toLocaleString("id-ID")} kg CO₂e/kWh</strong></div></div><button className="feature-button" onClick={() => navigate("analysis", "Energi & laporan")}>Lihat perhitungan energi</button></section></div>}
      <p className="control-disclaimer">Panel prototipe; pembacaan simulasi bukan data mesin. Keputusan proses dan keselamatan tetap mengikuti SOP serta inspeksi QC.</p>
    </div>
  );
}

function PlatenDetail({ demo, data, coldestZone, hottest, delta, selected, onSelect, windZone }: {
  demo: boolean; data: DemoDataset; coldestZone: DemoZone; hottest: number; delta: number;
  selected: number; onSelect: (zone: number) => void; windZone: number | null;
}) {
  const { zones, cycles } = data;
  const zone = zones.find((item) => item.id === selected) ?? zones[0];
  return <div className="view-content" key={`platen-${demo}`}>
    <div className="platen-detail-grid">
      <section className="panel platen-main" aria-labelledby="platen-title">
        <div className="section-head"><div><h2 id="platen-title">Platen atas</h2><p>Pilih zona untuk membandingkan suhu</p></div><span className="section-meta">{demo ? "4 sensor · °C" : "Menunggu sensor"}</span></div>
        <PlatenMap zones={zones} coldestZone={coldestZone} demo={demo} large selected={selected} onSelect={onSelect} windZone={windZone} />
      </section>
      <section className="panel zone-detail" aria-labelledby="zone-title">
        <div className="section-head"><div><h2 id="zone-title">Zona {selected}</h2><p>{zone.position} · platen atas</p></div><StatusTag tone={!demo || selected !== coldestZone.id ? "neutral" : "hold"}>{!demo ? "Offline" : selected === coldestZone.id ? "Periksa" : "Zona lain"}</StatusTag></div>
        <div className="zone-primary"><span>Suhu sensor</span><strong>{demo ? `${t1(zone.temperature)}°C` : "—"}</strong></div>
        <div className="zone-readout"><span>Di bawah zona terpanas</span><strong>{demo ? `${hottest - zone.temperature}°C` : "—"}</strong></div>
        <div className="zone-note">{demo ? selected === coldestZone.id ? "Verifikasi pembacaan zona ini sesuai SOP sebelum QC." : "Belum ada ambang tervalidasi untuk menyimpulkan kondisi zona." : "Menunggu data dari gateway dan sensor platen."}</div>
      </section>
    </div>
    <div className="detail-grid"><ThermalChart demo={demo} readings={data.readings} cycleId={cycles[0]?.id ?? "KLR-025"} /><ZoneSpreadChart demo={demo} selected={selected} zones={zones} hottest={hottest} delta={delta} /></div>
    <p className="control-disclaimer">Peta dan batas contoh belum terkalibrasi. Selalu ikuti SOP mesin untuk keselamatan proses.</p>
  </div>;
}

export function Dashboard() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [view, setView] = useState<View>("overview");
  const [tab, setTab] = useState<string>(sections.overview.tabs[0]);
  const [mapMode, setMapMode] = useState<"2D" | "3D">("2D");
  const [qc, setQc] = useState<Record<string, string>>({});

  const [demo, setDemo] = useState(true);
  const { snapshot, setZoneCount, setSupplyMode, setMachinePhase, simulateGatewayState, registerBatch, dataset } = useTelemetry({ demo });
  const { cycles, zones, readings } = dataset;
  const { hottestZone, coldestZone, hottest, delta } = zoneMetrics(zones);
  const activeCycle = cycles[0] ?? null;
  const energyScale = Math.ceil(Math.max(...cycles.map((cycle) => cycle.energyKwh), 1));
  const [selectedCycle, setSelectedCycle] = useState(() => activeCycle?.id ?? "KLR-025");
  const [qrOpen, setQrOpen] = useState(false);
  const [selectedZone, setSelectedZone] = useState(() => coldestZone.id);
  const [windZone, setWindZone] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    scrollFor();
  }, [view, tab]);
  const [transfer, setTransfer] = useState<OutlineTransfer | null>(null);
  const switchTimer = useRef<number | null>(null);
  const windTimer = useRef<number | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem("kalora-theme");
    document.documentElement.dataset.theme = saved === "dark" ? "dark" : "light";
  }, []);

  useEffect(() => {
    let active = true;
    restoreSession().then((restored) => {
      if (!active) return;
      setSession(restored);
      setAuthReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  function toggleTheme() {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("kalora-theme", next);
  }

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  useEffect(() => () => {
    if (switchTimer.current) window.clearTimeout(switchTimer.current);
    if (windTimer.current) window.clearTimeout(windTimer.current);
  }, []);

  function openZone(zone: number, pointer: boolean) {
    if (windTimer.current) window.clearTimeout(windTimer.current);
    setSelectedZone(zone);
    if (pointer && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setWindZone(zone);
      windTimer.current = window.setTimeout(() => {
        setWindZone(null);
        windTimer.current = null;
      }, 260);
    } else {
      setWindZone(null);
      windTimer.current = null;
    }
    navigate("analysis", false, "Peta suhu");
  }

  function goTo(section: View, nextTab: string) {
    navigate(section, false, nextTab);
  }

  function navigate(next: View, animateOutline = false, nextTab = sections[next].tabs[0] as string) {
    setTab(nextTab);
    if (next === view) {
      scrollFor();
      setMenuOpen(false);
      return;
    }
    if (switchTimer.current) window.clearTimeout(switchTimer.current);

    const sidebar = document.querySelector<HTMLElement>(".sidebar");
    const fromButton = sidebar?.querySelector<HTMLElement>(`[data-view="${view}"]`);
    const toButton = sidebar?.querySelector<HTMLElement>(`[data-view="${next}"]`);
    const expanded = sidebar && (sidebar.getBoundingClientRect().width >= 160 || window.matchMedia("(max-width: 800px)").matches);
    const shouldTransfer = animateOutline && expanded && fromButton && toButton && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    setView(next);
    if (!shouldTransfer) {
      setTransfer(null);
      setMenuOpen(false);
      return;
    }

    setTransfer({ from: view, to: next, distance: toButton.getBoundingClientRect().top - fromButton.getBoundingClientRect().top });
    switchTimer.current = window.setTimeout(() => {
      setTransfer(null);
      setMenuOpen(false);
      switchTimer.current = null;
    }, 290);
  }

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background)] text-[var(--muted)] text-sm">
        Memeriksa sesi Kalora...
      </div>
    );
  }

  if (!session) {
    return <LoginScreen onSuccess={(nextSession) => setSession(nextSession)} onToggleTheme={toggleTheme} />;
  }

  return (
    <div className="dashboard-shell">
      <Sidebar view={view} tab={tab} onChange={navigate} onSub={(section, nextTab) => navigate(section, false, nextTab)} transfer={transfer} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="workspace">
        <header className="topbar">
          <button type="button" className="mobile-menu icon-button" aria-label="Buka navigasi" onClick={() => setMenuOpen(true)}><Icon name="menu" /></button>
          <div className="topbar-brand"><Brand /></div>
          <span className="topbar-page">{sections[view].label}</span>
          <div className="topbar-right">
            <button type="button" className="topbar-chip demo-toggle" title={demo ? "Sembunyikan contoh" : "Tampilkan contoh simulasi"} aria-label={demo ? "Sembunyikan data simulasi" : "Tampilkan data simulasi"} aria-pressed={demo} onClick={() => setDemo((value) => !value)}>
              <span className={`chip-dot ${demo ? "chip-dot-demo" : ""}`} /><span className="demo-toggle-desktop">{demo ? "Simulasi aktif" : "Tanpa data"}</span><span className="demo-toggle-mobile">{demo ? "Demo" : "Coba demo"}</span>
            </button>
            <button type="button" className="topbar-chip theme-toggle" onClick={toggleTheme} aria-label="Ganti mode terang atau gelap">
              <span className="theme-light-only"><Icon name="moon" size={18} /><span>Mode gelap</span></span>
              <span className="theme-dark-only"><Icon name="sun" size={18} /><span>Mode terang</span></span>
            </button>
            <span className="topbar-chip connection"><span className="connection-dot" />{demo ? `Gateway ${snapshot.gateway.status.toLowerCase()} · ${snapshot.gateway.deviceId}` : "Mesin belum terhubung"}</span>
            <span className="topbar-chip" title={session.user.email}>
              <strong>{session.user.name}</strong> · {session.user.role}
            </span>
            <button
              type="button"
              className="topbar-chip"
              onClick={() => void logoutKalora().then(() => setSession(null))}
            >
              Keluar
            </button>
          </div>
        </header>
        <main className="main-content" id="konten">
          {/* Sub-pages are titled by their own section heading, so the section label is not repeated here. */}
          {sections[view].tabs.length <= 1 && <div className="page-heading"><div><h1>{view === "overview" ? "Pusat kendali" : sections[view].label}</h1><p>{demo ? `Simulasi · ${tabPurpose[tab] ?? pagePurpose[view]}` : "Mesin belum terhubung. Aktifkan simulasi untuk melihat contoh alur dan data."}</p></div></div>}
          {view === "overview" ? <Overview demo={demo} data={dataset} coldestZone={coldestZone} hottestZone={hottestZone} hottest={hottest} delta={delta} activeCycle={activeCycle} energyScale={energyScale} readings={readings} navigate={goTo} onZoneSelect={openZone} qc={qc} /> : <div className="view-content">
            {view === "analysis" && tab === "Peta suhu" && demo && <section id="peta-suhu" className="content-section"><div className="content-heading"><h1>Peta suhu · {activeCycle?.id ?? "KLR-025"}</h1><p>Cuplikan zona dari siklus contoh {activeCycle?.id ?? "KLR-025"}. Model 3D adalah konsep, bukan alat kendali.</p></div><div className="map-mode" role="group" aria-label="Tampilan peta suhu"><button type="button" className={mapMode === "2D" ? "active" : ""} aria-pressed={mapMode === "2D"} onClick={() => setMapMode("2D")}>2D</button><button type="button" className={mapMode === "3D" ? "active" : ""} aria-pressed={mapMode === "3D"} onClick={() => setMapMode("3D")}>3D</button></div>{mapMode === "2D" ? <PlatenDetail demo={demo} data={dataset} coldestZone={coldestZone} hottest={hottest} delta={delta} selected={selectedZone} onSelect={setSelectedZone} windZone={windZone} /> : <div className="platen-detail-grid scene-layout"><section className="panel"><div className="section-head"><div><h2>Model press 3D</h2><p>Konsep empat zona. Ukuran dan posisi sensor fisik belum divalidasi.</p></div></div><Platen3D temperatures={zones.map((zone) => zone.temperature)} series={readings} selected={selectedZone} onSelect={setSelectedZone} /></section><div className="scene-evidence"><section className="panel scene-readout"><div className="section-head"><div><h2>Zona {selectedZone}</h2><p>{zones[selectedZone - 1].position} · contoh sensor tepi</p></div></div><div className="zone-primary"><span>Suhu cuplikan akhir (S8)</span><strong>{t1(zones[selectedZone - 1].temperature)} °C</strong></div><div className="zone-readout"><span>Selisih pada cuplikan akhir</span><strong>{t1(hottest - zones[selectedZone - 1].temperature)} °C</strong></div><p className="feature-notice">Belum ada ukuran platen, posisi probe, atau pengukuran suhu inti. Gunakan tampilan ini hanya untuk menelusuri contoh.</p></section><ZoneSpreadChart demo={demo} selected={selectedZone} zones={zones} hottest={hottest} delta={delta} /></div></div>}</section>}
            {view === "telemetry" && <><TelemetryHeatmapGrid zones={snapshot.zones} zoneCount={snapshot.zoneCount} onZoneCountChange={setZoneCount} deltaTMax={snapshot.deltaTMax} phase={snapshot.phase} onPhaseChange={setMachinePhase} dwellSeconds={snapshot.dwellSeconds} targetDwellSeconds={snapshot.targetDwellSeconds} demo={demo} /><div className="sim-work-grid"><PowerMetricsChart phases={snapshot.powerPhases} history={snapshot.powerHistory} supplyMode={snapshot.supplyMode} onSupplyModeChange={setSupplyMode} totalPowerKw={snapshot.totalPowerKw} avgPowerFactor={snapshot.avgPowerFactor} cycleEnergyKwh={snapshot.cycleEnergyKwh} demo={demo} /><GatewayHealthCard gateway={snapshot.gateway} onSimulateStatus={simulateGatewayState} demo={demo} /></div></>}
            <Workspaces section={view} tab={tab} demo={demo} data={dataset} onGo={goTo} onCycleChange={setSelectedCycle} selectedCycle={selectedCycle} qc={qc} onQc={(id, outcome) => setQc((previous) => ({ ...previous, [id]: outcome }))} />
            {view === "analysis" && tab === "Rekomendasi" && <AiAdvisorPanel snapshot={snapshot} demo={demo} />}
            {view === "production" && tab === "Batch & Bahan" && <section id="batch-lineage" className="content-section"><div className="content-heading"><h2>Batch aktif dari gateway</h2><p>SIMULASI · QR, kelembapan, regrind, lalu jejak konteks.</p></div><section className="overview-facts" aria-label="Batch aktif simulasi"><div><span>Batch aktif</span><strong>{snapshot.activeBatch.id}</strong></div><div><span>Komposisi</span><strong>{snapshot.activeBatch.hdpeRatio}% HDPE · {snapshot.activeBatch.ppRatio}% PP</strong></div><div><span>Kelembapan</span><strong>{snapshot.activeBatch.moisturePct}% · {snapshot.activeBatch.moistureStatus}</strong></div><div><span>Regrind</span><strong>{snapshot.activeBatch.regrindPct}%</strong></div></section><div className="feature-actions"><button type="button" className="feature-button" onClick={() => setQrOpen(true)}>Pindai QR batch</button><span className="feature-notice">QR dan paspor hanya pratinjau; belum diterbitkan.</span></div><ContextGraphLineage nodes={snapshot.lineage} demo={demo} /></section>}
            {view === "settings" && (
              <>
                <section className="panel flex flex-col gap-3" aria-labelledby="active-session-title">
                  <div className="section-head">
                    <div>
                      <h2 id="active-session-title">Sesi Pengguna Aktif</h2>
                      <p>Identitas tercatat untuk aksi QC, pemindaian QR batch, dan audit trail.</p>
                    </div>
                    <span className="status-tag status-good">{session.mode === "BACKEND_API" ? "JWT Terverifikasi" : "Sesi Demo"}</span>
                  </div>
                  <section className="overview-facts" aria-label="Detail sesi aktif">
                    <div><span>Nama</span><strong>{session.user.name}</strong></div>
                    <div><span>Email</span><strong>{session.user.email}</strong></div>
                    <div><span>Peran</span><strong>{session.user.role}</strong></div>
                    <div><span>Tenant</span><strong>{session.user.tenantId}</strong></div>
                  </section>
                </section>
                <section id="audit-trail" className="content-section"><div className="content-heading"><h2>Jejak audit</h2><p>SIMULASI · perubahan tercatat per peran dan tenant.</p></div><AuditLogVisualizer logs={snapshot.auditLogs} demo={demo} /></section>
              </>
            )}
          </div>}
        </main>
      </div>
      <FeedstockBatchModal open={qrOpen} onClose={() => setQrOpen(false)} activeBatch={snapshot.activeBatch} onSaveBatch={(batch) => { registerBatch(batch, { name: session.user.name, role: session.user.role }); setQrOpen(false); }} />
    </div>
  );
}
