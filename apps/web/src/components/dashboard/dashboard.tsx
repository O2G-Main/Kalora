"use client";

import Image from "next/image";
import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { Activity, GitBranch, QrCode, ShieldCheck } from "lucide-react";
import { useTelemetry } from "@/hooks/useTelemetry";
import { TelemetryHeatmapGrid } from "@/components/dashboard/p0/TelemetryHeatmapGrid";
import { PowerMetricsChart } from "@/components/dashboard/p0/PowerMetricsChart";
import { GatewayHealthCard } from "@/components/dashboard/p0/GatewayHealthCard";
import { FeedstockBatchModal } from "@/components/dashboard/p0/FeedstockBatchModal";
import { ContextGraphLineage } from "@/components/dashboard/p0/ContextGraphLineage";
import { AuditLogVisualizer } from "@/components/dashboard/p0/AuditLogVisualizer";

type View = "overview" | "platen" | "telemetry" | "lineage" | "audit";
type OutlineTransfer = { from: View; to: View; distance: number };
type Zone = { id: number; temperature: number; position: string };

const zones: Zone[] = [
  { id: 1, temperature: 183, position: "Kiri atas" },
  { id: 2, temperature: 181, position: "Kanan atas" },
  { id: 3, temperature: 170, position: "Kiri bawah" },
  { id: 4, temperature: 182, position: "Kanan bawah" },
];
const readings = [38, 66, 93, 122, 144, 159, 166, 170];
const activeCycle = { id: "KLR-025", material: "HDPE", energy: 6.8, quality: "Tahan" };
const cycles = [
  { id: "KLR-024", material: "HDPE / PP", energy: 7.2, quality: "Lolos" },
  { id: "KLR-023", material: "HDPE", energy: 6.6, quality: "Lolos" },
  { id: "KLR-022", material: "PP", energy: 7.8, quality: "Tahan" },
];
const coldestZone = zones.reduce((lowest, zone) => zone.temperature < lowest.temperature ? zone : lowest);
const hottestZone = zones.reduce((highest, zone) => zone.temperature > highest.temperature ? zone : highest);
const hottest = hottestZone.temperature;
const delta = hottest - coldestZone.temperature;
const energyCycles = [activeCycle, ...cycles];
const energyScale = Math.ceil(Math.max(...energyCycles.map((cycle) => cycle.energy)));

function Icon({ name, size = 19 }: { name: "overview" | "platen" | "arrow" | "menu" | "close" | "sun" | "moon"; size?: number }) {
  const paths = {
    overview: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    platen: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M12 3v18M3 12h18" /></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    close: <path d="M5 5l14 14M19 5 5 19" />,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
    moon: <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z" />,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function Brand({ compact = false }: { compact?: boolean }) {
  return <span className="brand"><Image src="/kalora-mark.svg" alt="" width={compact ? 32 : 38} height={compact ? 32 : 38} loading="eager" /><span className="brand-name">kalora<span className="brand-period">.</span></span></span>;
}

function Sidebar({ view, onChange, transfer, open, onClose }: { view: View; onChange: (view: View, animate: boolean) => void; transfer: OutlineTransfer | null; open: boolean; onClose: () => void }) {
  const items: ReadonlyArray<{
    id: View;
    label: string;
    icon: "overview" | "platen" | "telemetry" | "lineage" | "audit";
  }> = [
    { id: "overview", label: "Ringkasan", icon: "overview" },
    { id: "platen", label: "Peta platen", icon: "platen" },
    { id: "telemetry", label: "Telemetri & Gateway", icon: "telemetry" },
    { id: "lineage", label: "Batch & Lineage", icon: "lineage" },
    { id: "audit", label: "Audit Trail", icon: "audit" },
  ];

  function renderNavIcon(icon: (typeof items)[number]["icon"]) {
    if (icon === "telemetry") return <Activity className="h-5 w-5" />;
    if (icon === "lineage") return <GitBranch className="h-5 w-5" />;
    if (icon === "audit") return <ShieldCheck className="h-5 w-5" />;
    return <Icon name={icon} />;
  }

  return <>
    {open && <button className="nav-scrim" aria-label="Tutup navigasi" onClick={onClose} />}
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`} aria-label="Navigasi utama">
      <div className="sidebar-top"><Brand compact /><button className="mobile-close icon-button" aria-label="Tutup navigasi" onClick={onClose}><Icon name="close" /></button></div>
      <div className="rail-caption">Workspace</div>
      <nav className="side-nav" aria-label="Halaman dashboard">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            title={item.label}
            aria-label={item.label}
            data-view={item.id}
            className={`nav-item ${view === item.id ? "selected" : ""} ${transfer?.from === item.id ? "departing" : ""} ${transfer?.to === item.id ? "arriving" : ""}`}
            aria-current={view === item.id ? "page" : undefined}
            onClick={(event) => onChange(item.id, event.detail > 0)}
          >
            {renderNavIcon(item.icon)}
            <span className="nav-label">{item.label}</span>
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
        ))}
      </nav>
    </aside>
  </>;
}

function StatusTag({ children, tone }: { children: React.ReactNode; tone: "warning" | "good" | "hold" | "neutral" }) {
  return <span className={`status-tag status-${tone}`}>{children}</span>;
}

function PlatenMap({ selected, onSelect, demo, large = false, windZone }: { selected?: number; onSelect?: (zone: number, pointer: boolean) => void; demo: boolean; large?: boolean; windZone?: number | null }) {
  return <div className={`platen-shell ${large ? "platen-large" : ""} ${demo ? "" : "platen-empty"}`}>
    <div className="platen-header"><span>Platen atas · 4 zona</span><span className="platen-orientation">Sisi operator ↓</span></div>
    <div className="platen-grid" role="group" aria-label="Peta suhu empat zona">
      {zones.map((zone) => {
        const body = <><span className="zone-number">Z{zone.id}</span><strong>{demo ? `${zone.temperature}°` : "–"}</strong><span className="zone-position">{zone.position}</span></>;
        const className = `zone ${demo && zone.id === coldestZone.id ? "zone-cold" : ""} ${selected === zone.id ? "zone-selected" : ""}`;
        return onSelect ? <button key={zone.id} type="button" className={className} aria-pressed={selected === zone.id} aria-label={`Zona ${zone.id}, ${zone.position}${demo ? `, ${zone.temperature} derajat Celsius` : ", belum ada data"}`} onClick={(event) => onSelect(zone.id, event.detail > 0)}>{body}</button> : <div key={zone.id} className={className}>{body}</div>;
      })}
      {windZone != null && <div className="map-wind" data-zone={windZone} aria-hidden="true">{Array.from({ length: 5 }, (_, index) => <i key={index} />)}</div>}
    </div>
    <div className="platen-footer"><span>Sensor tepi platen</span><span>{demo ? `Z${coldestZone.id} · titik terdingin` : "Menunggu sensor"}</span></div>
  </div>;
}

function ThermalChart({ demo }: { demo: boolean }) {
  const points = readings.map((value, index) => `${52 + index * 69},${192 - (value / 200) * 160}`).join(" ");
  return <section className="panel chart-panel" aria-labelledby="thermal-title"><div className="section-head"><div><h2 id="thermal-title">Suhu zona 3</h2><p>{demo ? "Sejak awal siklus · 35 menit" : "Menunggu data sensor"}</p></div><span className="section-meta">{demo ? "Simulasi KLR-025" : "Belum ada siklus"}</span></div>
    {demo ? <div className="chart-wrap"><svg className="thermal-chart" viewBox="0 0 560 245" role="img" aria-label="Grafik simulasi suhu zona 3 naik dari 38 hingga 170 derajat Celsius selama 35 menit">
      {[0, 50, 100, 150, 200].map((tick) => <g key={tick}><line x1="52" y1={192 - tick / 200 * 160} x2="535" y2={192 - tick / 200 * 160} className="chart-grid" /><text x="39" y={196 - tick / 200 * 160} textAnchor="end" className="chart-tick">{tick}°</text></g>)}
      <line x1="52" y1="52" x2="535" y2="52" className="chart-limit" /><text x="535" y="45" textAnchor="end" className="chart-limit-label">contoh target 175°</text>
      <polyline points={points} fill="none" className="chart-line" /><circle cx="535" cy={192 - (readings.at(-1)! / 200) * 160} r="4" className="chart-end" />
      {[0, 10, 20, 30, 35].map((minute) => <text key={minute} x={52 + (minute / 35) * 483} y="224" textAnchor={minute === 0 ? "start" : minute === 35 ? "end" : "middle"} className="chart-tick">{minute} m</text>)}
    </svg></div> : <div className="chart-empty"><span>Belum ada pembacaan suhu.</span><small>Hubungkan gateway untuk menampilkan kurva per siklus.</small></div>}
  </section>;
}

function EnergyChart({ demo }: { demo: boolean }) {
  return <section className="panel energy-panel" aria-labelledby="energy-title">
    <div className="section-head"><div><h2 id="energy-title">Energi per siklus</h2><p>{demo ? "Empat siklus sampel · kWh" : "Menunggu data meter"}</p></div><span className="section-meta">{demo ? `0–${energyScale} kWh` : "Belum ada siklus"}</span></div>
    {demo ? <div className="energy-bars">
      {energyCycles.map((cycle) => <div className="energy-row" key={cycle.id}>
        <span className="energy-id">{cycle.id}<small>{cycle.material}</small></span>
        <div className="energy-track" role="meter" aria-label={`Energi ${cycle.id}`} aria-valuemin={0} aria-valuemax={energyScale} aria-valuenow={cycle.energy}><span className={cycle.id === activeCycle.id ? "energy-current" : ""} style={{ width: `${cycle.energy / energyScale * 100}%` }} /></div>
        <strong>{cycle.energy.toFixed(1).replace(".", ",")}</strong>
        <StatusTag tone={cycle.quality === "Lolos" ? "good" : "hold"}>{cycle.quality}</StatusTag>
      </div>)}
    </div> : <div className="chart-empty"><span>Belum ada riwayat energi.</span><small>Data muncul setelah meter dan gateway terhubung.</small></div>}
  </section>;
}

function ZoneSpreadChart({ demo, selected }: { demo: boolean; selected: number }) {
  const scale = Math.max(delta, 1);
  return <section className="panel spread-panel" aria-labelledby="spread-title">
    <div className="section-head"><div><h2 id="spread-title">Selisih antar zona</h2><p>Dibanding zona terpanas · °C</p></div><span className="section-meta">{demo ? `0–${delta} °C` : "Belum ada data"}</span></div>
    {demo ? <div className="spread-bars">
      {zones.map((zone) => <div className={`spread-row ${selected === zone.id ? "spread-selected" : ""}`} key={zone.id}>
        <span>Z{zone.id}</span>
        <div className="spread-track" role="meter" aria-label={`Selisih zona ${zone.id} dari zona terpanas`} aria-valuemin={0} aria-valuemax={scale} aria-valuenow={hottest - zone.temperature}><span style={{ width: `${(hottest - zone.temperature) / scale * 100}%` }} /></div>
        <strong>{hottest - zone.temperature}°</strong>
      </div>)}
    </div> : <div className="chart-empty"><span>Belum ada perbandingan zona.</span><small>Hubungkan sensor platen untuk melihat sebaran suhu.</small></div>}
  </section>;
}

function Overview({ demo, navigate, onZoneSelect }: { demo: boolean; navigate: (view: View) => void; onZoneSelect: (zone: number, pointer: boolean) => void }) {
  return (
    <div className="view-content control-view" key={`overview-${demo}`}>
      <div className="control-top">
        <section className="panel overview-map" aria-labelledby="map-title">
          <div className="section-head"><div><h2 id="map-title">Peta panas platen</h2><p>Sentuh zona untuk melihat detail</p></div><span className="section-meta">{demo ? "4 sensor · °C" : "Menunggu sensor"}</span></div>
          <PlatenMap demo={demo} selected={demo ? coldestZone.id : undefined} onSelect={onZoneSelect} />
          {demo && <div className="map-key"><span><i className="key-normal" />Zona lain</span><span><i className="key-cold" />Perlu diperiksa</span></div>}
        </section>
        <section className="signal-panel" aria-labelledby="signal-title">
          <div className="signal-header"><span>{demo ? `${activeCycle.id} · ${activeCycle.material}` : "Belum ada siklus"}</span><StatusTag tone={demo ? "hold" : "neutral"}>{demo ? "QC tertahan" : "Offline"}</StatusTag></div>
          <h2 id="signal-title">{demo ? `Periksa zona ${coldestZone.id}` : "Menunggu mesin"}</h2>
          <p className="signal-summary">{demo ? "Selisih suhu dari zona terpanas. Periksa sensor dan heater sebelum keputusan QC." : "Hubungkan gateway dan sensor untuk menampilkan pembacaan."}</p>
          <div className="signal-value"><span>Selisih antar zona</span><strong>{demo ? `${delta}°C` : "—"}</strong>{!demo && <small>Belum ada pembacaan</small>}</div>
          {demo && <div className="signal-range" role="img" aria-label={`Rentang suhu ${coldestZone.temperature} sampai ${hottest} derajat Celsius`}><div className="signal-range-track"><i /><i /></div><div className="signal-range-labels"><span>{coldestZone.temperature}° · Z{coldestZone.id}</span><span>{hottest}° · Z{hottestZone.id}</span></div></div>}
          <div className="signal-meta"><div><span>Energi</span><strong>{demo ? `${activeCycle.energy.toFixed(1).replace(".", ",")} kWh` : "—"}</strong></div><div><span>Indeks kematangan</span><strong>{demo ? "0,76" : "—"}</strong></div></div>
          <button className="signal-action" type="button" onClick={() => navigate("platen")}>Lihat detail platen <Icon name="arrow" size={18} /></button>
        </section>
      </div>
      <div className="control-charts">
        <ThermalChart demo={demo} />
        <EnergyChart demo={demo} />
      </div>
      <p className="control-disclaimer">Panel prototipe; pembacaan simulasi bukan data mesin. Keputusan proses dan keselamatan tetap mengikuti SOP serta inspeksi QC.</p>
    </div>
  );
}

function PlatenDetail({ demo, selected, onSelect, windZone }: { demo: boolean; selected: number; onSelect: (zone: number) => void; windZone: number | null }) {
  const zone = zones.find((item) => item.id === selected)!;
  return <div className="view-content" key={`platen-${demo}`}>
    <div className="platen-detail-grid">
      <section className="panel platen-main" aria-labelledby="platen-title">
        <div className="section-head"><div><h2 id="platen-title">Platen atas</h2><p>Pilih zona untuk membandingkan suhu</p></div><span className="section-meta">{demo ? "4 sensor · °C" : "Menunggu sensor"}</span></div>
        <PlatenMap demo={demo} large selected={selected} onSelect={onSelect} windZone={windZone} />
      </section>
      <section className="panel zone-detail" aria-labelledby="zone-title">
        <div className="section-head"><div><h2 id="zone-title">Zona {selected}</h2><p>{zone.position} · platen atas</p></div><StatusTag tone={!demo || selected !== coldestZone.id ? "neutral" : "hold"}>{!demo ? "Offline" : selected === coldestZone.id ? "Periksa" : "Zona lain"}</StatusTag></div>
        <div className="zone-primary"><span>Suhu sensor</span><strong>{demo ? `${zone.temperature}°C` : "—"}</strong></div>
        <div className="zone-readout"><span>Di bawah zona terpanas</span><strong>{demo ? `${hottest - zone.temperature}°C` : "—"}</strong></div>
        <div className="zone-note">{demo ? selected === coldestZone.id ? "Periksa sensor dan heater sebelum QC." : "Tidak ada anomali pada contoh siklus ini." : "Menunggu data dari gateway dan sensor platen."}</div>
      </section>
    </div>
    <div className="detail-grid"><ThermalChart demo={demo} /><ZoneSpreadChart demo={demo} selected={selected} /></div>
    <p className="control-disclaimer">Peta dan batas contoh belum terkalibrasi. Selalu ikuti SOP mesin untuk keselamatan proses.</p>
  </div>;
}

export function Dashboard() {
  const [view, setView] = useState<View>("overview");
  const [demo, setDemo] = useState(true);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const [selectedZone, setSelectedZone] = useState(coldestZone.id);
  const [windZone, setWindZone] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [transfer, setTransfer] = useState<OutlineTransfer | null>(null);
  const switchTimer = useRef<number | null>(null);
  const windTimer = useRef<number | null>(null);

  const {
    snapshot,
    transport,
    setZoneCount,
    setSupplyMode,
    setMachinePhase,
    simulateGatewayState,
    registerBatch,
  } = useTelemetry({ demo });

  useEffect(() => {
    const saved = window.localStorage.getItem("kalora-theme");
    document.documentElement.dataset.theme = saved === "dark" ? "dark" : "light";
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
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
  }, []);

  function handleSaveBatch(batch: Parameters<typeof registerBatch>[0]) {
    registerBatch(batch);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToastMessage(
      `Batch ${batch.id} (${batch.hdpeRatio}% HDPE / ${batch.ppRatio}% PP · ${batch.weightKg} kg) ditautkan ke siklus aktif.`
    );
    toastTimer.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimer.current = null;
    }, 5000);
  }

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
    navigate("platen");
  }

  function navigate(next: View, animateOutline = false) {
    if (next === view) {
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

  return (
    <div className="dashboard-shell">
      <Sidebar view={view} onChange={navigate} transfer={transfer} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="workspace">
        <header className="topbar">
          <button type="button" className="mobile-menu icon-button" aria-label="Buka navigasi" onClick={() => setMenuOpen(true)}><Icon name="menu" /></button>
          <div className="topbar-brand"><Brand /></div>
          <span className="topbar-page">
            {view === "overview"
              ? "Ringkasan"
              : view === "platen"
                ? "Peta platen"
                : view === "telemetry"
                  ? "Telemetri & Gateway"
                  : view === "lineage"
                    ? "Batch & Lineage"
                    : "Audit Trail"}
          </span>
          <div className="topbar-right">
            <button
              type="button"
              className="topbar-chip"
              onClick={() => setQrModalOpen(true)}
              aria-label="Pindai QR Batch Feedstock"
            >
              <QrCode className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Scan QR Batch</span>
            </button>
            <button type="button" className="topbar-chip demo-toggle" aria-label={demo ? "Sembunyikan data simulasi" : "Tampilkan data simulasi"} aria-pressed={demo} onClick={() => setDemo((value) => !value)}>
              <span className={`chip-dot ${demo ? "chip-dot-demo" : ""}`} /><span>{demo ? "Simulasi aktif" : "Tanpa data"}</span>
            </button>
            <button type="button" className="topbar-chip theme-toggle" onClick={toggleTheme} aria-label="Ganti mode terang atau gelap">
              <span className="theme-light-only"><Icon name="moon" size={18} /><span>Mode gelap</span></span>
              <span className="theme-dark-only"><Icon name="sun" size={18} /><span>Mode terang</span></span>
            </button>
            <span className="topbar-chip connection">
              <span
                className={`connection-dot ${
                  demo && snapshot.gateway.status === "CONNECTED" ? "!bg-emerald-500" : ""
                }`}
              />
              {demo
                ? transport === "SSE"
                  ? "SSE Terhubung"
                  : `Gateway ${snapshot.gateway.status}`
                : "Mesin belum terhubung"}
            </span>
          </div>
        </header>
        <main className="main-content" id="konten">
          <div className="page-heading">
            <div>
              <h1>
                {view === "overview"
                  ? "Pusat kendali"
                  : view === "platen"
                    ? "Peta platen"
                    : view === "telemetry"
                      ? "Telemetri & Gateway"
                      : view === "lineage"
                        ? "Batch & Lineage"
                        : "Audit Trail"}
              </h1>
              <p>
                {view === "overview"
                  ? demo
                    ? `Siklus ${snapshot.cycleId} · ${snapshot.materialLabel} · ${snapshot.phase}`
                    : "Mesin belum terhubung · tidak ada pembacaan"
                  : view === "platen"
                    ? demo
                      ? `${snapshot.cycleId} · empat zona · simulasi`
                      : "Menunggu pembacaan dari sensor platen"
                    : view === "telemetry"
                      ? `Akuisisi 4–8 zona termal, PowerFeeder L1–L3, dan ESP32-S3 (${snapshot.gateway.deviceId})`
                      : view === "lineage"
                        ? `Batch aktif ${snapshot.activeBatch.id} (${snapshot.activeBatch.hdpeRatio}% HDPE / ${snapshot.activeBatch.ppRatio}% PP)`
                        : "Jejak audit append-only per Tenant ID dan Role"}
              </p>
            </div>
          </div>
          {view === "overview" && (
            <div className="view-content">
              <Overview demo={demo} navigate={navigate} onZoneSelect={openZone} />
              <GatewayHealthCard
                gateway={snapshot.gateway}
                onSimulateStatus={simulateGatewayState}
                demo={demo}
              />
            </div>
          )}
          {view === "platen" && (
            <PlatenDetail demo={demo} selected={selectedZone} onSelect={setSelectedZone} windZone={windZone} />
          )}
          {view === "telemetry" && (
            <div className="view-content">
              <TelemetryHeatmapGrid
                zones={snapshot.zones}
                zoneCount={snapshot.zoneCount}
                onZoneCountChange={setZoneCount}
                deltaTMax={snapshot.deltaTMax}
                phase={snapshot.phase}
                onPhaseChange={setMachinePhase}
                dwellSeconds={snapshot.dwellSeconds}
                targetDwellSeconds={snapshot.targetDwellSeconds}
                demo={demo}
              />
              <div className="grid gap-4 xl:grid-cols-[1.25fr_0.95fr]">
                <PowerMetricsChart
                  phases={snapshot.powerPhases}
                  history={snapshot.powerHistory}
                  supplyMode={snapshot.supplyMode}
                  onSupplyModeChange={setSupplyMode}
                  totalPowerKw={snapshot.totalPowerKw}
                  avgPowerFactor={snapshot.avgPowerFactor}
                  cycleEnergyKwh={snapshot.cycleEnergyKwh}
                  demo={demo}
                />
                <GatewayHealthCard
                  gateway={snapshot.gateway}
                  onSimulateStatus={simulateGatewayState}
                  demo={demo}
                />
              </div>
            </div>
          )}
          {view === "lineage" && (
            <div className="view-content">
              <section className="panel grid gap-4 md:grid-cols-[1.2fr_1fr_auto] md:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="status-tag status-good">Batch Aktif</span>
                    <span className="font-mono text-xs text-[var(--muted)]">
                      {snapshot.activeBatch.qrCode}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-semibold">
                    {snapshot.activeBatch.id} · {snapshot.activeBatch.supplier}
                  </h2>
                  {/* Visual HDPE/PP Split Bar */}
                  <div className="mt-2.5">
                    <div className="mb-1 flex justify-between text-[11px] font-medium">
                      <span className="text-[var(--accent)]">
                        HDPE {snapshot.activeBatch.hdpeRatio}%
                      </span>
                      <span className="text-[var(--amber)]">
                        PP {snapshot.activeBatch.ppRatio}%
                      </span>
                    </div>
                    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--track)]">
                      <div
                        className="h-full bg-[var(--accent)] transition-all"
                        style={{ width: `${snapshot.activeBatch.hdpeRatio}%` }}
                      />
                      <div
                        className="h-full bg-[var(--amber)] transition-all"
                        style={{ width: `${snapshot.activeBatch.ppRatio}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Visual Moisture & Regrind Gauges */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-3">
                    <span className="text-[10px] text-[var(--muted)]">Kelembapan</span>
                    <div className="mt-0.5 text-base font-semibold tabular-nums">
                      {snapshot.activeBatch.moisturePct}%
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--track)]">
                      <div
                        className={`h-full rounded-full ${
                          snapshot.activeBatch.moistureStatus === "LEMBAP_VENTING"
                            ? "bg-amber-500"
                            : "bg-[var(--accent)]"
                        }`}
                        style={{ width: `${Math.min(100, snapshot.activeBatch.moisturePct * 12)}%` }}
                      />
                    </div>
                  </div>
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-3">
                    <span className="text-[10px] text-[var(--muted)]">Regrind (Maks 30%)</span>
                    <div className="mt-0.5 text-base font-semibold tabular-nums">
                      {snapshot.activeBatch.regrindPct}%
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--track)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent)]"
                        style={{ width: `${Math.min(100, (snapshot.activeBatch.regrindPct / 30) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setQrModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--background)] hover:opacity-90"
                >
                  <QrCode className="h-4 w-4" />
                  Pindai QR Batch
                </button>
              </section>
              <ContextGraphLineage nodes={snapshot.lineage} demo={demo} />
            </div>
          )}
          {view === "audit" && (
            <div className="view-content">
              <AuditLogVisualizer logs={snapshot.auditLogs} demo={demo} />
            </div>
          )}
        </main>
        <FeedstockBatchModal
          open={qrModalOpen}
          onClose={() => setQrModalOpen(false)}
          activeBatch={snapshot.activeBatch}
          onSaveBatch={handleSaveBatch}
        />
        {toastMessage && (
          <div
            role="status"
            className="fixed right-5 bottom-5 z-50 flex max-w-md items-center gap-3 rounded-2xl border border-[var(--accent)] bg-[var(--surface-solid)] px-4 py-3 text-xs shadow-lg"
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
            <span className="flex-1 font-medium">{toastMessage}</span>
            <button
              type="button"
              onClick={() => {
                navigate("lineage");
                setToastMessage(null);
              }}
              className="shrink-0 rounded-full bg-[var(--accent)] px-3 py-1 text-[11px] font-semibold text-[var(--background)]"
            >
              Lihat Lineage
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
