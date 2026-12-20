"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import type {
  AuditLogEntry,
  ContextGraphNode,
  FeedstockBatch,
  GatewayConnectionStatus,
  MachinePhase,
  PowerFeederPhase,
  PowerHistoryPoint,
  SupplyMode,
  TelemetrySnapshot,
  ThermalZone,
  ZoneHealth,
} from "@/types/kalora";
import {
  DEMO_EMISSION_FACTOR,
  INITIAL_ANCHOR_MS,
  EQUIPMENT,
  MATERIAL_LOTS,
  SENSORS,
  appendCycle,
  buildCompletedCycle,
  demoEmissionsKg,
  energyByPhase,
  materialInputsFromBatch,
  materialLabelForBatch,
  nextCycleId,
  seedHistory,
  summarizeBatch,
  zonesFromCycle,
  type BatchRecord,
  type CompletedCycle,
  type DemoDataset,
  type ZonePeakTemps,
} from "@/lib/telemetry-history";
import { syncQrBatchToBackend } from "@/lib/kalora-api";

const ZONE_POSITIONS_8 = [
  "Kiri atas depan",
  "Kanan atas depan",
  "Kiri tengah",
  "Kanan tengah",
  "Kiri bawah depan",
  "Kanan bawah depan",
  "Kiri belakang",
  "Kanan belakang",
];

const ZONE_POSITIONS_4 = [
  "Kiri atas",
  "Kanan atas",
  "Kiri bawah",
  "Kanan bawah",
];

function formatClock(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function classifyZoneHealth(
  temp: number,
  hottestTemp: number,
  maxAllowedTemp: number
): ZoneHealth {
  const delta = hottestTemp - temp;
  if (temp > maxAllowedTemp || delta > 12) return "OVERHEAT";
  if (delta > 10 || temp > maxAllowedTemp - 10) return "WARMING";
  return "OK";
}

function createInitialZones(count: 4 | 8): ThermalZone[] {
  const baseTemps8 = [183.4, 181.2, 179.8, 182.1, 169.5, 181.7, 180.4, 182.6];
  const baseTemps4 = [183.4, 181.2, 169.5, 182.1];
  const temps = count === 4 ? baseTemps4 : baseTemps8;
  const positions = count === 4 ? ZONE_POSITIONS_4 : ZONE_POSITIONS_8;
  const hottest = Math.max(...temps);
  const now = INITIAL_ANCHOR_MS;

  return temps.map((temp, idx) => {
    const history = Array.from({ length: 8 }, (_, step) => {
      const t = new Date(now - (7 - step) * 30_000);
      const progress = (step + 1) / 8;
      const histTemp = Number((38 + (temp - 38) * Math.pow(progress, 0.55)).toFixed(1));
      const dTdt = Number((1.4 + (1 - progress) * 2.8 + (idx === 2 || idx === 4 ? -0.4 : 0.1)).toFixed(2));
      return { time: formatClock(t), temp: histTemp, dTdt };
    });

    return {
      id: idx + 1,
      label: `Z${idx + 1}`,
      position: positions[idx],
      temperature: temp,
      targetTemp: 185,
      dTdt: history[history.length - 1].dTdt,
      health: classifyZoneHealth(temp, hottest, 210),
      history,
    };
  });
}

function createInitialPowerPhases(mode: SupplyMode): PowerFeederPhase[] {
  if (mode === "1-PHASE-LAB") {
    return [
      {
        phase: "L1",
        voltage: 221.4,
        current: 8.6,
        powerKw: 1.82,
        powerFactor: 0.96,
        energyKwh: 2.4,
      },
    ];
  }
  return [
    { phase: "L1", voltage: 381.2, current: 14.8, powerKw: 5.42, powerFactor: 0.94, energyKwh: 2.3 },
    { phase: "L2", voltage: 379.6, current: 11.2, powerKw: 3.98, powerFactor: 0.82, energyKwh: 2.1 },
    { phase: "L3", voltage: 382.0, current: 14.5, powerKw: 5.31, powerFactor: 0.93, energyKwh: 2.4 },
  ];
}

function createInitialPowerHistory(): PowerHistoryPoint[] {
  const now = INITIAL_ANCHOR_MS;
  return Array.from({ length: 8 }, (_, i) => {
    const t = new Date(now - (7 - i) * 30_000);
    const l1 = Number((5.2 + Math.sin(i * 0.7) * 0.4).toFixed(2));
    const l2 = Number((3.9 + Math.cos(i * 0.5) * 0.3).toFixed(2));
    const l3 = Number((5.1 + Math.sin(i * 0.6) * 0.35).toFixed(2));
    return {
      time: formatClock(t),
      l1Kw: l1,
      l2Kw: l2,
      l3Kw: l3,
      totalKw: Number((l1 + l2 + l3).toFixed(2)),
      avgPf: Number((0.89 + Math.sin(i * 0.4) * 0.03).toFixed(2)),
    };
  });
}

const DEFAULT_BATCH: FeedstockBatch = {
  id: "FB-2026-089",
  qrCode: "KLR:FB-2026-089:HDPE75-PP25:18.4KG",
  supplier: "Bank Sampah Induk Surabaya",
  origin: "Tutup Botol Pascakonsumsi · Koridor Sidoarjo",
  hdpeRatio: 75,
  ppRatio: 25,
  weightKg: 18.4,
  moisturePct: 1.8,
  moistureStatus: "KERING",
  regrindPct: 15,
  regrindCycles: 1,
  scannedAt: "2026-12-08T12:41:00+07:00",
};

function buildLineage(batch: FeedstockBatch, deltaTMax: number, energyKwh: number): ContextGraphNode[] {
  const hasThermalAlert = deltaTMax > 12;
  const scope2Kg = Number((energyKwh * 0.85).toFixed(2));
  return [
    {
      id: batch.id,
      type: "FeedstockBatch",
      title: "Feedstock Batch",
      subtitle: batch.supplier,
      status: "PASS",
      timestamp: "12:41 WIB",
      auditHash: "0x8a4f...c91e",
      metrics: [
        { label: "HDPE / PP", value: `${batch.hdpeRatio}% / ${batch.ppRatio}%` },
        { label: "Massa", value: `${batch.weightKg.toFixed(1)} kg` },
        { label: "Kelembapan", value: `${batch.moisturePct}% (${batch.moistureStatus === "KERING" ? "Kering" : "Lembap"})` },
      ],
      note: batch.origin,
    },
    {
      id: "SPL-089-A",
      type: "ShredPrepLot",
      title: "Shred Prep Lot",
      subtitle: "Pencampuran & Regrind",
      status: batch.moistureStatus === "LEMBAP_VENTING" ? "HOLD" : "PASS",
      timestamp: "12:44 WIB",
      auditHash: "0x3d21...7b04",
      metrics: [
        { label: "Regrind", value: `${batch.regrindPct}% (Siklus ${batch.regrindCycles}/2)` },
        { label: "Target Amplop", value: batch.ppRatio > 20 ? "190–205°C" : "175–190°C" },
      ],
      note: batch.moistureStatus === "LEMBAP_VENTING" ? "Perlu siklus venting uap air >100°C" : "Rasio campuran dalam batas aman",
    },
    {
      id: "KLR-025",
      type: "PressCycle",
      title: "Press Cycle",
      subtitle: "Hot-Press 120×60 cm",
      status: hasThermalAlert ? "HOLD" : "PASS",
      timestamp: "12:52 WIB",
      auditHash: "0x9f12...4e8a",
      metrics: [
        { label: "ΔTmax", value: `${deltaTMax.toFixed(1)}°C` },
        { label: "Energi", value: `${energyKwh.toFixed(2)} kWh` },
        { label: "Cure Index", value: hasThermalAlert ? "0.76 (Tahan)" : "0.94" },
      ],
      note: hasThermalAlert ? "Gradien >12°C terdeteksi pada zona tepi" : "Distribusi termal merata",
    },
    {
      id: "CS-025",
      type: "CoolingStation",
      title: "Cooling Station",
      subtitle: "Cold-Press Clamp",
      status: "PENDING",
      timestamp: "Menunggu",
      auditHash: "0x5c77...11ab",
      metrics: [
        { label: "Target Transfer", value: "≤ 120 dtk" },
        { label: "Target Inti", value: "< 75°C" },
      ],
      note: "Menunggu fase COOL_TRANSFER selesai",
    },
    {
      id: "PL-12060-025",
      type: "PolymerLot",
      title: "Polymer Lot",
      subtitle: "SKU 120×60×15 mm",
      status: "PENDING",
      timestamp: "Menunggu QC",
      auditHash: "0x2b09...88df",
      metrics: [
        { label: "Status QC", value: hasThermalAlert ? "HOLD (Periksa)" : "Siap Uji" },
        { label: "SEC Estimasi", value: `${(energyKwh / Math.max(batch.weightKg, 1)).toFixed(2)} kWh/kg` },
      ],
    },
    {
      id: "DPP-025",
      type: "CarbonPassport",
      title: "Carbon Passport",
      subtitle: "QR DPP Provisional",
      status: "PENDING",
      timestamp: "Provisional",
      auditHash: "0xe740...f312",
      metrics: [
        { label: "Scope 2", value: `${scope2Kg} kg CO₂e` },
        { label: "Grid EF", value: "0.85 kg/kWh (Jamali)" },
      ],
      note: "Paspor terkunci permanen setelah PolymerLot lolos QC",
    },
  ];
}

const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: "AUD-904",
    timestamp: "12:52:18 WIB",
    actor: "solver-deterministic-v1.4",
    role: "SUPERVISOR",
    tenantId: "ROBRIES-SBY-01",
    action: "THERMAL_GRADIENT_HOLD",
    entityType: "PressCycle",
    entityId: "KLR-025",
    oldValue: "status: RUNNING (ΔT 8.4°C)",
    newValue: "status: HOLD (ΔT 13.9°C)",
    reason: "Gradien antar-zona melampaui ambang 12°C & PF fasa L2 turun ke 0.82",
    hash: "sha256:9f12c4...4e8a",
  },
  {
    id: "AUD-903",
    timestamp: "12:44:05 WIB",
    actor: "Rama Wijaya",
    role: "OPERATOR",
    tenantId: "ROBRIES-SBY-01",
    action: "BATCH_PREP_LINKED",
    entityType: "ShredPrepLot",
    entityId: "SPL-089-A",
    oldValue: "regrind: 0% · unlinked",
    newValue: "regrind: 15% (1/2) · linked FB-2026-089",
    reason: "Penambahan regrind internal dalam batas ≤25 wt%",
    hash: "sha256:3d21a8...7b04",
  },
  {
    id: "AUD-902",
    timestamp: "12:41:12 WIB",
    actor: "Rama Wijaya",
    role: "OPERATOR",
    tenantId: "ROBRIES-SBY-01",
    action: "QR_BATCH_SCANNED",
    entityType: "FeedstockBatch",
    entityId: "FB-2026-089",
    oldValue: "—",
    newValue: "HDPE 75% / PP 25% · 18.4 kg · Kering",
    reason: "Pemindaian QR gate masuk lini Hot-Press 01",
    hash: "sha256:8a4fe1...c91e",
  },
  {
    id: "AUD-901",
    timestamp: "12:30:00 WIB",
    actor: "Budi Santoso",
    role: "TECHNICIAN",
    tenantId: "ROBRIES-SBY-01",
    action: "GATEWAY_RESYNC_ACK",
    entityType: "Gateway",
    entityId: "ESP32-S3-HP01",
    oldValue: "seq: 4180 / ack: 4168 (12 buffered)",
    newValue: "seq: 4180 / ack: 4180 (0 buffered)",
    reason: "Pemulihan koneksi Wi-Fi workshop tanpa duplikasi baris",
    hash: "sha256:1c88b0...5d29",
  },
];

function createInitialSnapshot(
  zoneCount: 4 | 8,
  supplyMode: SupplyMode,
  cycleId: string
): TelemetrySnapshot {
  const zones = createInitialZones(zoneCount);
  const temps = zones.map((z) => z.temperature);
  const hottest = Math.max(...temps);
  const coldest = Math.min(...temps);
  const deltaTMax = Number((hottest - coldest).toFixed(1));
  const hottestZoneId = zones.find((z) => z.temperature === hottest)?.id ?? 1;
  const coldestZoneId = zones.find((z) => z.temperature === coldest)?.id ?? 3;
  const powerPhases = createInitialPowerPhases(supplyMode);
  const totalPowerKw = Number(powerPhases.reduce((acc, p) => acc + p.powerKw, 0).toFixed(2));
  const cycleEnergyKwh = 6.8;
  const avgPowerFactor = Number(
    (powerPhases.reduce((acc, p) => acc + p.powerFactor, 0) / powerPhases.length).toFixed(2)
  );

  return {
    cycleId,
    machineId: "HP-ROBRIES-01",
    materialLabel: "HDPE 75% / PP 25%",
    phase: "CLAMPED",
    dwellSeconds: 1140,
    targetDwellSeconds: 1500,
    zoneCount,
    zones,
    deltaTMax,
    coldestZoneId,
    hottestZoneId,
    supplyMode,
    powerPhases,
    powerHistory: createInitialPowerHistory(),
    totalPowerKw,
    cycleEnergyKwh,
    avgPowerFactor,
    coreCureIndex: 0.76,
    gateway: {
      deviceId: "ESP32-S3-HP01",
      firmware: "chainguard-v2.4.1",
      status: "CONNECTED",
      seq: 4218,
      ackSeq: 4218,
      bufferCapacityDays: 7,
      bufferUsagePct: 4,
      pendingPackets: 0,
      lastSeenIso: "2026-12-08T05:52:00.000Z",
      staleSeconds: 1,
      isStale: false,
      rssiDbm: -61,
    },
    activeBatch: DEFAULT_BATCH,
    lineage: buildLineage(DEFAULT_BATCH, deltaTMax, cycleEnergyKwh),
    auditLogs: INITIAL_AUDIT_LOGS,
  };
}

export interface UseTelemetryOptions {
  demo: boolean;
  sseUrl?: string;
}

interface TelemetryState {
  snapshot: TelemetrySnapshot;
  cycles: CompletedCycle[];
  batches: BatchRecord[];
}

type TelemetryAction =
  | { type: "zone-count"; count: 4 | 8 }
  | { type: "supply-mode"; mode: SupplyMode }
  | { type: "phase"; phase: MachinePhase }
  | { type: "gateway"; status: GatewayConnectionStatus }
  | { type: "batch"; batch: FeedstockBatch }
  | { type: "merge"; payload: Partial<TelemetrySnapshot> }
  | { type: "tick"; tick: number; nowMs: number };

function createInitialState(): TelemetryState {
  const { cycles, batches } = seedHistory();
  return {
    // The eight seeded cycles are complete; the live cycle continues after them.
    snapshot: createInitialSnapshot(4, "3-PHASE-380V", nextCycleId(cycles)),
    cycles,
    batches,
  };
}

function tickState(state: TelemetryState, tick: number, nowMs: number): TelemetryState {
  const prev = state.snapshot;
  const now = new Date(nowMs);
  const timeLabel = formatClock(now);
  const maxTempLimit = prev.activeBatch.ppRatio > 20 ? 230 : 210;

  const updatedZonesRaw = prev.zones.map((zone, idx) => {
    const drift = Math.sin(tick * 0.4 + idx) * 0.45;
    const coldBias = idx === 2 || (prev.zoneCount === 8 && idx === 4) ? -0.15 : 0.1;
    const nextTemp = Number(Math.max(150, Math.min(225, zone.temperature + drift + coldBias)).toFixed(1));
    const nextDtDt = Number(((nextTemp - zone.temperature) * 2 + 0.35).toFixed(2));
    const nextHistory = [
      ...zone.history.slice(-11),
      { time: timeLabel, temp: nextTemp, dTdt: nextDtDt },
    ];
    return {
      ...zone,
      temperature: nextTemp,
      dTdt: nextDtDt,
      history: nextHistory,
    };
  });

  const temps = updatedZonesRaw.map((z) => z.temperature);
  const hottest = Math.max(...temps);
  const coldest = Math.min(...temps);
  const deltaTMax = Number((hottest - coldest).toFixed(1));

  const zones: ThermalZone[] = updatedZonesRaw.map((z) => ({
    ...z,
    health: classifyZoneHealth(z.temperature, hottest, maxTempLimit),
  }));

  const powerPhases = prev.powerPhases.map((p, idx) => {
    const loadFactor = prev.phase === "OPEN" ? 0.32 : prev.phase === "COOL_TRANSFER" ? 0.18 : 1;
    const baseKw = prev.supplyMode === "1-PHASE-LAB" ? 1.8 : idx === 1 ? 4.0 : 5.35;
    const powerKw = Number((baseKw * loadFactor + Math.sin(tick * 0.5 + idx) * 0.18).toFixed(2));
    const current = Number(((powerKw * 1000) / (p.voltage * p.powerFactor)).toFixed(1));
    return {
      ...p,
      powerKw,
      current,
      energyKwh: Number((p.energyKwh + powerKw * (3 / 3600)).toFixed(3)),
    };
  });

  const totalPowerKw = Number(powerPhases.reduce((acc, p) => acc + p.powerKw, 0).toFixed(2));
  const cycleEnergyKwh = Number((prev.cycleEnergyKwh + totalPowerKw * (3 / 3600)).toFixed(2));
  const avgPowerFactor = Number(
    (powerPhases.reduce((acc, p) => acc + p.powerFactor, 0) / powerPhases.length).toFixed(2)
  );

  const nextPowerHistory: PowerHistoryPoint[] = [
    ...prev.powerHistory.slice(-11),
    {
      time: timeLabel,
      l1Kw: powerPhases[0]?.powerKw ?? 0,
      l2Kw: powerPhases[1]?.powerKw ?? 0,
      l3Kw: powerPhases[2]?.powerKw ?? 0,
      totalKw: totalPowerKw,
      avgPf: avgPowerFactor,
    },
  ];

  const nextSeq = prev.gateway.seq + 1;
  const nextAck =
    prev.gateway.status === "CONNECTED"
      ? nextSeq
      : prev.gateway.status === "RESYNCING"
        ? Math.min(nextSeq, prev.gateway.ackSeq + 2)
        : prev.gateway.ackSeq;
  const pending = Math.max(0, nextSeq - nextAck);

  const dwellSeconds = prev.phase === "CLAMPED" ? prev.dwellSeconds + 3 : prev.dwellSeconds;
  // A cycle completes when CLAMPED dwell reaches the target; the same update wraps it to OPEN,
  // so the next tick cannot complete the same cycle twice.
  const completes = prev.phase === "CLAMPED" && dwellSeconds >= prev.targetDwellSeconds;

  let cycles = state.cycles;
  let cycleId = prev.cycleId;
  if (completes) {
    const peakZoneTemps: ZonePeakTemps = {};
    for (const zone of zones) peakZoneTemps[zone.id] = zone.temperature;
    const completed = buildCompletedCycle({
      id: prev.cycleId,
      materialLabel: materialLabelForBatch(prev.activeBatch),
      energyKwh: cycleEnergyKwh,
      peakZoneTemps,
      tempSeries:
        zones.find((z) => z.id === 3)?.history.slice(-8).map((point) => Math.round(point.temp)) ??
        state.cycles[0]?.tempSeries ??
        [0],
      massKg: null,
      phase: "Selesai",
      inputs: materialInputsFromBatch(prev.activeBatch),
      finishedAt: `${timeLabel.replaceAll(".", ":")} WIB`,
    });
    cycles = appendCycle(cycles, completed);
    cycleId = nextCycleId(cycles);
  }

  const snapshot: TelemetrySnapshot = {
    ...prev,
    cycleId,
    phase: completes ? "OPEN" : prev.phase,
    dwellSeconds: completes ? 0 : dwellSeconds,
    zones,
    deltaTMax,
    hottestZoneId: zones.find((z) => z.temperature === hottest)?.id ?? 1,
    coldestZoneId: zones.find((z) => z.temperature === coldest)?.id ?? 3,
    powerPhases,
    powerHistory: nextPowerHistory,
    totalPowerKw,
    cycleEnergyKwh: completes ? 0 : cycleEnergyKwh,
    avgPowerFactor,
    coreCureIndex: Number(Math.min(0.99, Math.max(0.45, 0.92 - deltaTMax * 0.012)).toFixed(2)),
    gateway: {
      ...prev.gateway,
      seq: nextSeq,
      ackSeq: nextAck,
      pendingPackets: pending,
      lastSeenIso: prev.gateway.status === "OFFLINE" ? prev.gateway.lastSeenIso : now.toISOString(),
      staleSeconds: prev.gateway.status === "OFFLINE" ? prev.gateway.staleSeconds + 3 : 1,
      isStale: prev.gateway.status === "OFFLINE",
    },
  };

  return { ...state, snapshot, cycles };
}

function registerBatchState(state: TelemetryState, batch: FeedstockBatch): TelemetryState {
  const prev = state.snapshot;
  const newAudit: AuditLogEntry = {
    id: `AUD-${Math.floor(905 + Math.random() * 90)}`,
    timestamp: `${formatClock(new Date())} WIB`,
    actor: "Operator Lini 01",
    role: "OPERATOR",
    tenantId: "ROBRIES-SBY-01",
    action: "QR_BATCH_SCANNED",
    entityType: "FeedstockBatch",
    entityId: batch.id,
    oldValue: `${prev.activeBatch.id} (${prev.activeBatch.hdpeRatio}/${prev.activeBatch.ppRatio})`,
    newValue: `${batch.id} (${batch.hdpeRatio}/${batch.ppRatio} · ${batch.weightKg} kg)`,
    reason:
      batch.moistureStatus === "LEMBAP_VENTING"
        ? "Batch terdeteksi lembap — aktifkan siklus venting uap air"
        : "Pemindaian QR batch baru pada mesin HP-ROBRIES-01",
    hash: `sha256:${Math.random().toString(16).slice(2, 8)}...${Math.random().toString(16).slice(2, 6)}`,
  };

  // Link the registered feedstock to the newest completed cycle so batch summaries stay reconcilable.
  const linkedCycleId = state.cycles[0]?.id;
  const batchId = `SIM-${batch.id}`;
  const batches =
    linkedCycleId && !state.batches.some((item) => item.id === batchId)
      ? [
          ...state.batches,
          { id: batchId, cycleIds: [linkedCycleId], status: "SIMULATED - bukan batch produksi" as const },
        ]
      : state.batches;

  return {
    ...state,
    batches,
    snapshot: {
      ...prev,
      materialLabel: `HDPE ${batch.hdpeRatio}% / PP ${batch.ppRatio}%`,
      activeBatch: batch,
      lineage: buildLineage(batch, prev.deltaTMax, prev.cycleEnergyKwh),
      auditLogs: [newAudit, ...prev.auditLogs],
    },
  };
}

function telemetryReducer(state: TelemetryState, action: TelemetryAction): TelemetryState {
  switch (action.type) {
    case "zone-count": {
      const zones = createInitialZones(action.count);
      const temps = zones.map((z) => z.temperature);
      const hottest = Math.max(...temps);
      const coldest = Math.min(...temps);
      const deltaTMax = Number((hottest - coldest).toFixed(1));
      return {
        ...state,
        snapshot: {
          ...state.snapshot,
          zoneCount: action.count,
          zones,
          deltaTMax,
          hottestZoneId: zones.find((z) => z.temperature === hottest)?.id ?? 1,
          coldestZoneId: zones.find((z) => z.temperature === coldest)?.id ?? 3,
        },
      };
    }
    case "supply-mode": {
      const powerPhases = createInitialPowerPhases(action.mode);
      const totalPowerKw = Number(powerPhases.reduce((acc, p) => acc + p.powerKw, 0).toFixed(2));
      const avgPowerFactor = Number(
        (powerPhases.reduce((acc, p) => acc + p.powerFactor, 0) / powerPhases.length).toFixed(2)
      );
      return {
        ...state,
        snapshot: {
          ...state.snapshot,
          supplyMode: action.mode,
          powerPhases,
          totalPowerKw,
          avgPowerFactor,
        },
      };
    }
    case "phase":
      return {
        ...state,
        snapshot: {
          ...state.snapshot,
          phase: action.phase,
          dwellSeconds: action.phase === "OPEN" ? 0 : state.snapshot.dwellSeconds,
        },
      };
    case "gateway": {
      const prev = state.snapshot;
      const pending = action.status === "CONNECTED" ? 0 : action.status === "RESYNCING" ? 18 : 46;
      const ackSeq = prev.gateway.seq - pending;
      return {
        ...state,
        snapshot: {
          ...prev,
          gateway: {
            ...prev.gateway,
            status: action.status,
            ackSeq,
            pendingPackets: pending,
            bufferUsagePct: action.status === "CONNECTED" ? 4 : action.status === "RESYNCING" ? 28 : 64,
            staleSeconds: action.status === "OFFLINE" ? 142 : action.status === "RESYNCING" ? 18 : 1,
            isStale: action.status === "OFFLINE",
          },
        },
      };
    }
    case "batch":
      return registerBatchState(state, action.batch);
    case "merge":
      return { ...state, snapshot: { ...state.snapshot, ...action.payload } };
    case "tick":
      return tickState(state, action.tick, action.nowMs);
  }
}

export function useTelemetry({ demo, sseUrl = "/api/telemetry/stream" }: UseTelemetryOptions) {
  const [state, dispatch] = useReducer(telemetryReducer, undefined, createInitialState);
  const [transport, setTransport] = useState<"SSE" | "SIMULATION">("SIMULATION");
  const tickRef = useRef(0);

  const setZoneCount = useCallback((count: 4 | 8) => {
    if (!demo) return;
    dispatch({ type: "zone-count", count });
  }, [demo]);

  const setSupplyMode = useCallback((mode: SupplyMode) => {
    if (!demo) return;
    dispatch({ type: "supply-mode", mode });
  }, [demo]);

  const setMachinePhase = useCallback((phase: MachinePhase) => {
    if (!demo) return;
    dispatch({ type: "phase", phase });
  }, [demo]);

  const simulateGatewayState = useCallback((status: GatewayConnectionStatus) => {
    if (!demo) return;
    dispatch({ type: "gateway", status });
  }, [demo]);

  const registerBatch = useCallback((batch: FeedstockBatch, actor?: { name: string; role: string }) => {
    if (!demo) return;
    dispatch({ type: "batch", batch });
    void syncQrBatchToBackend(batch, actor);
  }, [demo]);

  useEffect(() => {
    if (!demo) {
      return;
    }

    let eventSource: EventSource | null = null;
    let fallbackTimer: number | null = null;

    const startSimulation = () => {
      if (fallbackTimer !== null) return;

      fallbackTimer = window.setInterval(() => {
        tickRef.current += 1;
        dispatch({ type: "tick", tick: tickRef.current, nowMs: Date.now() });
      }, 3000);
    };

    try {
      if (typeof window !== "undefined" && "EventSource" in window && process.env.NEXT_PUBLIC_KALORA_SSE === "true") {
        eventSource = new EventSource(sseUrl);
        eventSource.onopen = () => setTransport("SSE");
        eventSource.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data) as Partial<TelemetrySnapshot>;
            dispatch({ type: "merge", payload });
          } catch {
            // Ignore malformed SSE frame
          }
        };
        eventSource.onerror = () => {
          eventSource?.close();
          setTransport("SIMULATION");
          startSimulation();
        };
      } else {
        startSimulation();
      }
    } catch {
      startSimulation();
    }

    return () => {
      eventSource?.close();
      if (fallbackTimer !== null) window.clearInterval(fallbackTimer);
    };
  }, [demo, sseUrl]);

  // Demo off keeps the schematic zone tiles for the existing no-data state but exposes no history.
  const cycles = useMemo(() => (demo ? state.cycles : []), [demo, state.cycles]);
  const batches = useMemo(() => (demo ? state.batches : []), [demo, state.batches]);
  const cycleDetails = useMemo(() => cycles.map((cycle) => cycle.detail), [cycles]);
  const activeCycleDetail = cycleDetails[0] ?? null;
  const batchSummaries = useMemo(
    () => batches.map((batch) => summarizeBatch(batch, cycles)),
    [batches, cycles]
  );
  const zones = useMemo(() => zonesFromCycle(state.cycles[0]), [state.cycles]);
  const readings = useMemo(() => state.cycles[0]?.tempSeries ?? [], [state.cycles]);

  const dataset = useMemo<DemoDataset>(
    () => ({
      cycles,
      cycleDetails,
      activeCycleDetail,
      batches,
      batchSummaries,
      zones,
      readings,
      materialLots: MATERIAL_LOTS,
      equipment: EQUIPMENT,
      sensors: SENSORS,
      demoEmissionFactor: DEMO_EMISSION_FACTOR,
    }),
    [cycles, cycleDetails, activeCycleDetail, batches, batchSummaries, zones, readings]
  );

  return {
    snapshot: state.snapshot,
    transport: demo ? transport : ("OFFLINE" as const),
    setZoneCount,
    setSupplyMode,
    setMachinePhase,
    simulateGatewayState,
    registerBatch,
    cycles,
    batches,
    activeCycleDetail,
    cycleDetails,
    batchSummaries,
    zones,
    readings,
    materialLots: MATERIAL_LOTS,
    equipment: EQUIPMENT,
    sensors: SENSORS,
    demoEmissionFactor: DEMO_EMISSION_FACTOR,
    energyByPhase,
    demoEmissionsKg,
    dataset,
  };
}
