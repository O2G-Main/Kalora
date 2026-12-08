// Deterministic SIMULATED history model: invented values, not machine telemetry or an audited record.
// Cycles are completed records; the active in-progress cycle lives in the telemetry snapshot.
import type { FeedstockBatch } from "@/types/kalora";

export type CycleQuality = "Lolos" | "Tahan" | "Tolak";
export type ZonePeakTemps = Record<number, number>;

export interface EnergyPhases {
  heatingKwh: number;
  holdingKwh: number;
  coolingKwh: number;
  idleKwh: number;
}

export type MaterialPolymer = "HDPE" | "PP";

export interface MaterialInput {
  lotId: string;
  polymer: MaterialPolymer;
  sharePercent: number;
  inputKg: number;
}

export interface CoolingEvidence {
  mode: "Pasif (contoh)";
  status: "Belum tercatat" | "Selesai (contoh)";
  note: string;
}

export interface CycleDetail {
  cycleId: string;
  equipmentId: string;
  inputs: MaterialInput[];
  energyPhases: EnergyPhases;
  cooling: CoolingEvidence;
  qcNote: string;
}

export interface CompletedCycle {
  id: string;
  materialLabel: string;
  energyKwh: number;
  peakZoneTemps: ZonePeakTemps;
  deltaTMax: number;
  quality: CycleQuality;
  coolingNote: string;
  finishedAt: string;
  massKg: number | null;
  phase: string;
  tempSeries: number[];
  detail: CycleDetail;
}

export type BatchStatus = "SIMULATED - bukan batch produksi";

export interface BatchRecord {
  id: string;
  cycleIds: string[];
  status: BatchStatus;
}

export interface BatchSummary {
  batchId: string;
  cycleCount: number;
  energyKwh: number;
  inputKg: number;
  knownGoodKg: number;
  missingGoodMassCount: number;
  goodMassKg: number | null;
  secKwhPerKg: number | null;
  demoEmissionsKg: number;
}

export interface DemoZone {
  id: number;
  temperature: number;
  position: string;
}

export interface MaterialLot {
  id: string;
  polymer: MaterialPolymer;
  provenance: string;
  evidence: "SIMULATED - tidak terlacak";
}

export interface Equipment {
  id: string;
  label: string;
  status: "Konsep simulasi";
  sensorIds: string[];
  sensorPlacement: "Skema empat zona; posisi fisik belum diverifikasi";
  calibration: "Tidak tersedia";
}

export interface Sensor {
  id: string;
  equipmentId: string;
  zoneId: number;
  status: "Contoh saja - bukan sensor langsung";
  placement: "Zona skematis, bukan koordinat probe";
}

export interface DemoEmissionFactor {
  kgCo2ePerKwh: number;
  basis: string;
  status: "SIMULATED - bukan faktor resmi";
}

export interface DemoDataset {
  cycles: CompletedCycle[];
  cycleDetails: CycleDetail[];
  activeCycleDetail: CycleDetail | null;
  batches: BatchRecord[];
  batchSummaries: BatchSummary[];
  zones: DemoZone[];
  readings: number[];
  materialLots: MaterialLot[];
  equipment: Equipment[];
  sensors: Sensor[];
  demoEmissionFactor: DemoEmissionFactor;
}

export const INITIAL_ANCHOR_MS = Date.UTC(2026, 11, 8, 5, 52, 0);
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const COOLING_NOTE = "Tidak ada kurva pendinginan atau durasi terukur.";

export const ZONE_POSITIONS = [
  "Kiri atas",
  "Kanan atas",
  "Kiri bawah",
  "Kanan bawah",
] as const;

export const MATERIAL_LOTS: MaterialLot[] = [
  { id: "SIM-HD-A", polymer: "HDPE", provenance: "Skenario cacahan pascakonsumsi A", evidence: "SIMULATED - tidak terlacak" },
  { id: "SIM-HD-B", polymer: "HDPE", provenance: "Skenario cacahan pascakonsumsi B", evidence: "SIMULATED - tidak terlacak" },
  { id: "SIM-PP-A", polymer: "PP", provenance: "Skenario cacahan pascaindustri A", evidence: "SIMULATED - tidak terlacak" },
];

export const EQUIPMENT: Equipment[] = [{
  id: "SIM-PRESS-01",
  label: "Press contoh",
  status: "Konsep simulasi",
  sensorIds: ZONE_POSITIONS.map((_, index) => `SIM-Z${index + 1}`),
  sensorPlacement: "Skema empat zona; posisi fisik belum diverifikasi",
  calibration: "Tidak tersedia",
}];

export const SENSORS: Sensor[] = ZONE_POSITIONS.map((_, index) => ({
  id: `SIM-Z${index + 1}`,
  equipmentId: "SIM-PRESS-01",
  zoneId: index + 1,
  status: "Contoh saja - bukan sensor langsung",
  placement: "Zona skematis, bukan koordinat probe",
}));

// Illustrative multiplier only; reporting needs a sourced, period-specific grid factor.
export const DEMO_EMISSION_FACTOR: DemoEmissionFactor = {
  kgCo2ePerKwh: 0.7,
  basis: "Asumsi demonstrasi listrik, tanpa sumber wilayah atau periode",
  status: "SIMULATED - bukan faktor resmi",
};

const round1 = (value: number) => Number(value.toFixed(1));
const round2 = (value: number) => Number(value.toFixed(2));

// Thresholds mirror the dashboard's ΔTmax bands: >12 °C holds, >14 °C rejects.
export function classifyCycleQuality(deltaTMax: number): CycleQuality {
  if (deltaTMax > 14) return "Tolak";
  if (deltaTMax > 12) return "Tahan";
  return "Lolos";
}

export function energyByPhase(phases: EnergyPhases): number {
  return phases.heatingKwh + phases.holdingKwh + phases.coolingKwh + phases.idleKwh;
}

export function demoEmissionsKg(energyKwh: number): number {
  return energyKwh * DEMO_EMISSION_FACTOR.kgCo2ePerKwh;
}

function clockString(epochMs: number): string {
  const date = new Date(epochMs + WIB_OFFSET_MS);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())} WIB`;
}

// Splits a cycle's integrated energy into phase allocations whose cents add up exactly.
export function allocateEnergyPhases(energyKwh: number): EnergyPhases {
  const cents = Math.round(energyKwh * 100);
  const heating = Math.round(cents * 0.47);
  const holding = Math.round(cents * 0.41);
  const cooling = Math.round(cents * 0.06);
  const idle = cents - heating - holding - cooling;
  return {
    heatingKwh: heating / 100,
    holdingKwh: holding / 100,
    coolingKwh: cooling / 100,
    idleKwh: idle / 100,
  };
}

export function materialLabelForBatch(batch: FeedstockBatch): string {
  if (batch.hdpeRatio > 0 && batch.ppRatio > 0) return "HDPE / PP";
  return batch.hdpeRatio > 0 ? "HDPE" : "PP";
}

export function materialInputsFromBatch(batch: FeedstockBatch): MaterialInput[] {
  const inputs: MaterialInput[] = [];
  if (batch.hdpeRatio > 0) {
    inputs.push({
      lotId: "SIM-HD-A",
      polymer: "HDPE",
      sharePercent: batch.hdpeRatio,
      inputKg: round1(batch.weightKg * (batch.hdpeRatio / 100)),
    });
  }
  if (batch.ppRatio > 0) {
    inputs.push({
      lotId: "SIM-PP-A",
      polymer: "PP",
      sharePercent: batch.ppRatio,
      inputKg: round1(batch.weightKg * (batch.ppRatio / 100)),
    });
  }
  return inputs;
}

function qcNoteFor(quality: CycleQuality): string {
  if (quality === "Tolak") return "Tolak pada skenario contoh; butuh inspeksi fisik.";
  if (quality === "Tahan") return "Tahan untuk pemeriksaan fisik; belum ada putusan otomatis.";
  return "Lolos pada skenario contoh; massa baik belum dicatat.";
}

export interface CompletedCycleInput {
  id: string;
  materialLabel: string;
  energyKwh: number;
  peakZoneTemps: ZonePeakTemps;
  tempSeries: number[];
  massKg: number | null;
  phase: string;
  inputs: MaterialInput[];
  finishedAt: string;
  energyPhases?: EnergyPhases;
  coolingStatus?: CoolingEvidence["status"];
  qcNote?: string;
}

export function buildCompletedCycle(input: CompletedCycleInput): CompletedCycle {
  const temps = Object.values(input.peakZoneTemps);
  const deltaTMax = temps.length ? round1(Math.max(...temps) - Math.min(...temps)) : 0;
  const quality = classifyCycleQuality(deltaTMax);
  const energyPhases = input.energyPhases ?? allocateEnergyPhases(input.energyKwh);
  const cooling: CoolingEvidence = {
    mode: "Pasif (contoh)",
    status: input.coolingStatus ?? "Belum tercatat",
    note: COOLING_NOTE,
  };
  const detail: CycleDetail = {
    cycleId: input.id,
    equipmentId: "SIM-PRESS-01",
    inputs: input.inputs,
    energyPhases,
    cooling,
    qcNote: input.qcNote ?? qcNoteFor(quality),
  };
  return {
    id: input.id,
    materialLabel: input.materialLabel,
    energyKwh: input.energyKwh,
    peakZoneTemps: input.peakZoneTemps,
    deltaTMax,
    quality,
    coolingNote: COOLING_NOTE,
    finishedAt: input.finishedAt,
    massKg: input.massKg,
    phase: input.phase,
    tempSeries: input.tempSeries,
    detail,
  };
}

type SeedRow = {
  id: string;
  materialLabel: string;
  energyKwh: number;
  massKg: number | null;
  phase: string;
  peaks: [number, number, number, number];
  tempSeries: number[];
  inputs: MaterialInput[];
  energyPhases: EnergyPhases;
  coolingStatus: CoolingEvidence["status"];
  qcNote: string;
};

const hd = (lotId: string, inputKg: number, sharePercent = 100): MaterialInput => ({ lotId, polymer: "HDPE", inputKg, sharePercent });
const pp = (inputKg: number, sharePercent = 100): MaterialInput => ({ lotId: "SIM-PP-A", polymer: "PP", inputKg, sharePercent });

// Invented sample rows for the eight completed cycles; quality and ΔTmax are derived, not typed in.
const SEED_ROWS: SeedRow[] = [
  { id: "KLR-025", materialLabel: "HDPE", energyKwh: 6.8, massKg: null, phase: "Penahanan", peaks: [183, 181, 170, 182], tempSeries: [38, 66, 93, 122, 144, 159, 166, 170], inputs: [hd("SIM-HD-A", 16)], energyPhases: { heatingKwh: 3.2, holdingKwh: 2.8, coolingKwh: 0.3, idleKwh: 0.5 }, coolingStatus: "Belum tercatat", qcNote: "Tahan untuk pemeriksaan fisik; belum ada putusan otomatis." },
  { id: "KLR-024", materialLabel: "HDPE / PP", energyKwh: 7.2, massKg: null, phase: "Selesai", peaks: [181, 180, 172, 180], tempSeries: [39, 68, 96, 125, 149, 163, 173, 178], inputs: [hd("SIM-HD-A", 9, 60), pp(6, 40)], energyPhases: { heatingKwh: 3.4, holdingKwh: 2.9, coolingKwh: 0.4, idleKwh: 0.5 }, coolingStatus: "Selesai (contoh)", qcNote: "Lolos pada skenario contoh; massa baik belum dicatat." },
  { id: "KLR-023", materialLabel: "HDPE", energyKwh: 6.6, massKg: null, phase: "Selesai", peaks: [180, 179, 172, 179], tempSeries: [37, 65, 94, 123, 146, 160, 172, 176], inputs: [hd("SIM-HD-A", 15)], energyPhases: { heatingKwh: 3.1, holdingKwh: 2.7, coolingKwh: 0.3, idleKwh: 0.5 }, coolingStatus: "Selesai (contoh)", qcNote: "Lolos pada skenario contoh; massa baik belum dicatat." },
  { id: "KLR-022", materialLabel: "PP", energyKwh: 7.8, massKg: null, phase: "Selesai", peaks: [187, 185, 174, 186], tempSeries: [40, 70, 101, 132, 155, 170, 180, 186], inputs: [pp(16)], energyPhases: { heatingKwh: 3.6, holdingKwh: 3.2, coolingKwh: 0.4, idleKwh: 0.6 }, coolingStatus: "Selesai (contoh)", qcNote: "Tahan untuk pemeriksaan fisik; bukan penolakan otomatis." },
  { id: "KLR-021", materialLabel: "HDPE / PP", energyKwh: 7.0, massKg: 14.2, phase: "Selesai", peaks: [184, 182, 175, 183], tempSeries: [38, 67, 97, 126, 150, 165, 175, 180], inputs: [hd("SIM-HD-B", 9, 60), pp(6, 40)], energyPhases: { heatingKwh: 3.3, holdingKwh: 2.8, coolingKwh: 0.4, idleKwh: 0.5 }, coolingStatus: "Selesai (contoh)", qcNote: "Lolos pada skenario contoh; massa baik ilustratif." },
  { id: "KLR-020", materialLabel: "PP", energyKwh: 7.4, massKg: 12.8, phase: "Selesai", peaks: [186, 184, 176, 185], tempSeries: [41, 72, 102, 133, 156, 171, 181, 187], inputs: [pp(14)], energyPhases: { heatingKwh: 3.5, holdingKwh: 3.0, coolingKwh: 0.4, idleKwh: 0.5 }, coolingStatus: "Selesai (contoh)", qcNote: "Lolos pada skenario contoh; massa baik ilustratif." },
  { id: "KLR-019", materialLabel: "HDPE", energyKwh: 6.9, massKg: null, phase: "Selesai", peaks: [182, 180, 169, 181], tempSeries: [38, 66, 95, 124, 147, 161, 171, 175], inputs: [hd("SIM-HD-B", 15)], energyPhases: { heatingKwh: 3.2, holdingKwh: 2.9, coolingKwh: 0.3, idleKwh: 0.5 }, coolingStatus: "Selesai (contoh)", qcNote: "Tahan untuk pemeriksaan fisik; massa baik tidak tersedia." },
  { id: "KLR-018", materialLabel: "HDPE / PP", energyKwh: 7.1, massKg: 13.5, phase: "Selesai", peaks: [183, 181, 174, 182], tempSeries: [39, 68, 98, 128, 151, 166, 176, 181], inputs: [hd("SIM-HD-B", 9, 60), pp(6, 40)], energyPhases: { heatingKwh: 3.3, holdingKwh: 2.9, coolingKwh: 0.4, idleKwh: 0.5 }, coolingStatus: "Selesai (contoh)", qcNote: "Lolos pada skenario contoh; massa baik ilustratif." },
];

// Newest first, exactly like the history the dashboard renders.
export function seedCycles(): CompletedCycle[] {
  return SEED_ROWS.map((row, index) => buildCompletedCycle({
    id: row.id,
    materialLabel: row.materialLabel,
    energyKwh: row.energyKwh,
    peakZoneTemps: { 1: row.peaks[0], 2: row.peaks[1], 3: row.peaks[2], 4: row.peaks[3] },
    tempSeries: row.tempSeries,
    massKg: row.massKg,
    phase: row.phase,
    inputs: row.inputs,
    energyPhases: row.energyPhases,
    coolingStatus: row.coolingStatus,
    qcNote: row.qcNote,
    // Fixed offsets keep the seeded clock deterministic.
    finishedAt: clockString(INITIAL_ANCHOR_MS + 18_000 - index * 19 * 60_000),
  }));
}

export const SEED_BATCHES: BatchRecord[] = [
  { id: "SIM-BATCH-A", cycleIds: ["KLR-025", "KLR-024", "KLR-023"], status: "SIMULATED - bukan batch produksi" },
  { id: "SIM-BATCH-B", cycleIds: ["KLR-022", "KLR-019"], status: "SIMULATED - bukan batch produksi" },
  { id: "SIM-BATCH-C", cycleIds: ["KLR-021", "KLR-020", "KLR-018"], status: "SIMULATED - bukan batch produksi" },
];

export function seedBatches(): BatchRecord[] {
  return SEED_BATCHES.map((batch) => ({ ...batch, cycleIds: [...batch.cycleIds] }));
}

export function seedHistory(): { cycles: CompletedCycle[]; batches: BatchRecord[] } {
  return { cycles: seedCycles(), batches: seedBatches() };
}

export function appendCycle(cycles: CompletedCycle[], cycle: CompletedCycle): CompletedCycle[] {
  // Idempotent so a repeated completion signal cannot duplicate one cycle.
  if (cycles.some((item) => item.id === cycle.id)) return cycles;
  return [cycle, ...cycles];
}

export function nextCycleId(cycles: CompletedCycle[]): string {
  const max = cycles.reduce((highest, cycle) => {
    const numeric = Number(cycle.id.replace(/\D/g, ""));
    return Number.isFinite(numeric) ? Math.max(highest, numeric) : highest;
  }, 0);
  return `KLR-${String(max + 1).padStart(3, "0")}`;
}

export function zonesFromCycle(cycle: CompletedCycle | undefined): DemoZone[] {
  if (!cycle) return [];
  return ZONE_POSITIONS.map((position, index) => ({
    id: index + 1,
    temperature: cycle.peakZoneTemps[index + 1],
    position,
  }));
}

// Partial known-good mass is not batch yield; SEC stays null until every cycle has good-mass data.
export function summarizeBatch(batch: BatchRecord, cycles: CompletedCycle[]): BatchSummary {
  const rows = batch.cycleIds.map((id) => {
    const cycle = cycles.find((item) => item.id === id);
    if (!cycle) throw new Error(`Unknown simulated cycle: ${id}`);
    return cycle;
  });
  const energyKwh = rows.reduce((sum, cycle) => sum + cycle.energyKwh, 0);
  const inputKg = rows.reduce((sum, cycle) => sum + cycle.detail.inputs.reduce((mass, input) => mass + input.inputKg, 0), 0);
  const knownGoodKg = rows.reduce((sum, cycle) => sum + (cycle.massKg ?? 0), 0);
  const missingGoodMassCount = rows.filter((cycle) => cycle.massKg === null).length;
  const goodMassKg = missingGoodMassCount === 0 ? knownGoodKg : null;
  return {
    batchId: batch.id,
    cycleCount: rows.length,
    energyKwh: round2(energyKwh),
    inputKg: round2(inputKg),
    knownGoodKg: round2(knownGoodKg),
    missingGoodMassCount,
    goodMassKg: goodMassKg === null ? null : round2(goodMassKg),
    secKwhPerKg: goodMassKg !== null && goodMassKg > 0 ? energyKwh / goodMassKg : null,
    demoEmissionsKg: demoEmissionsKg(energyKwh),
  };
}
