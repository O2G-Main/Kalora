// Deterministic SIMULATED fixture: invented values, not machine telemetry or an audited production record.
// Temperatures are ordered sample indices, not timestamps, intervals, or calibrated physical probe positions.
export type Zone = { id: number; temperature: number; position: string };
export type Cycle = {
  id: string; material: string; energy: number; quality: "Lolos" | "Tahan";
  massKg: number | null; phase: string; tempSeries: number[];
};

export const zones: Zone[] = [
  { id: 1, temperature: 183, position: "Kiri atas" },
  { id: 2, temperature: 181, position: "Kanan atas" },
  { id: 3, temperature: 170, position: "Kiri bawah" },
  { id: 4, temperature: 182, position: "Kanan bawah" },
];
export const readings = [38, 66, 93, 122, 144, 159, 166, 170];
export const cycles: Cycle[] = [
  { id: "KLR-025", material: "HDPE", energy: 6.8, quality: "Tahan", massKg: null, phase: "Penahanan", tempSeries: readings },
  { id: "KLR-024", material: "HDPE / PP", energy: 7.2, quality: "Lolos", massKg: null, phase: "Selesai", tempSeries: [39, 68, 96, 125, 149, 163, 173, 178] },
  { id: "KLR-023", material: "HDPE", energy: 6.6, quality: "Lolos", massKg: null, phase: "Selesai", tempSeries: [37, 65, 94, 123, 146, 160, 172, 176] },
  { id: "KLR-022", material: "PP", energy: 7.8, quality: "Tahan", massKg: null, phase: "Selesai", tempSeries: [40, 70, 101, 132, 155, 170, 180, 186] },
  { id: "KLR-021", material: "HDPE / PP", energy: 7.0, quality: "Lolos", massKg: 14.2, phase: "Selesai", tempSeries: [38, 67, 97, 126, 150, 165, 175, 180] },
  { id: "KLR-020", material: "PP", energy: 7.4, quality: "Lolos", massKg: 12.8, phase: "Selesai", tempSeries: [41, 72, 102, 133, 156, 171, 181, 187] },
  { id: "KLR-019", material: "HDPE", energy: 6.9, quality: "Tahan", massKg: null, phase: "Selesai", tempSeries: [38, 66, 95, 124, 147, 161, 171, 175] },
  { id: "KLR-018", material: "HDPE / PP", energy: 7.1, quality: "Lolos", massKg: 13.5, phase: "Selesai", tempSeries: [39, 68, 98, 128, 151, 166, 176, 181] },
];
export const coldestZone = zones.reduce((a, b) => a.temperature < b.temperature ? a : b);
export const hottestZone = zones.reduce((a, b) => a.temperature > b.temperature ? a : b);
export const spread = hottestZone.temperature - coldestZone.temperature;

export type EnergyPhases = { heatingKwh: number; holdingKwh: number; coolingKwh: number; idleKwh: number };
export type MaterialInput = { lotId: string; polymer: "HDPE" | "PP"; sharePercent: number; inputKg: number };
export type CoolingEvidence = { mode: "Pasif (contoh)"; status: "Belum tercatat" | "Selesai (contoh)"; note: string };
export type CycleDetail = {
  cycleId: string; equipmentId: string; inputs: MaterialInput[]; energyPhases: EnergyPhases;
  cooling: CoolingEvidence; qcNote: string;
};
export type MaterialLot = { id: string; polymer: MaterialInput["polymer"]; provenance: string; evidence: "SIMULATED - tidak terlacak" };

// Provenance labels describe invented scenarios, not verified suppliers or traceable physical stock.
export const materialLots: MaterialLot[] = [
  { id: "SIM-HD-A", polymer: "HDPE", provenance: "Skenario cacahan pascakonsumsi A", evidence: "SIMULATED - tidak terlacak" },
  { id: "SIM-HD-B", polymer: "HDPE", provenance: "Skenario cacahan pascakonsumsi B", evidence: "SIMULATED - tidak terlacak" },
  { id: "SIM-PP-A", polymer: "PP", provenance: "Skenario cacahan pascaindustri A", evidence: "SIMULATED - tidak terlacak" },
];
export type Equipment = {
  id: string; label: string; status: "Konsep simulasi"; sensorIds: string[];
  sensorPlacement: "Skema empat zona; posisi fisik belum diverifikasi"; calibration: "Tidak tersedia";
};
export type Sensor = {
  id: string; equipmentId: string; zoneId: number;
  status: "Contoh saja - bukan sensor langsung"; placement: "Zona skematis, bukan koordinat probe";
};
export const equipment: Equipment[] = [{
  id: "SIM-PRESS-01", label: "Press contoh", status: "Konsep simulasi",
  sensorIds: zones.map((zone) => `SIM-Z${zone.id}`),
  sensorPlacement: "Skema empat zona; posisi fisik belum diverifikasi", calibration: "Tidak tersedia",
}];
export const sensors: Sensor[] = zones.map((zone) => ({
  id: `SIM-Z${zone.id}`, equipmentId: equipment[0].id, zoneId: zone.id,
  status: "Contoh saja - bukan sensor langsung", placement: "Zona skematis, bukan koordinat probe",
}));

const coolingDone: CoolingEvidence = { mode: "Pasif (contoh)", status: "Selesai (contoh)", note: "Tidak ada kurva pendinginan atau durasi terukur." };
const coolingUnknown: CoolingEvidence = { mode: "Pasif (contoh)", status: "Belum tercatat", note: "Tidak ada kurva pendinginan atau durasi terukur." };
const hd = (lotId: string, inputKg: number, sharePercent = 100): MaterialInput => ({ lotId, polymer: "HDPE", inputKg, sharePercent });
const pp = (inputKg: number, sharePercent = 100): MaterialInput => ({ lotId: "SIM-PP-A", polymer: "PP", inputKg, sharePercent });

// Phase allocations are invented kWh, not meter channels or validated operating thresholds.
export const cycleDetails: CycleDetail[] = [
  { cycleId: "KLR-025", equipmentId: "SIM-PRESS-01", inputs: [hd("SIM-HD-A", 16)], energyPhases: { heatingKwh: 3.2, holdingKwh: 2.8, coolingKwh: 0.3, idleKwh: 0.5 }, cooling: coolingUnknown, qcNote: "Tahan untuk pemeriksaan fisik; belum ada putusan otomatis." },
  { cycleId: "KLR-024", equipmentId: "SIM-PRESS-01", inputs: [hd("SIM-HD-A", 9, 60), pp(6, 40)], energyPhases: { heatingKwh: 3.4, holdingKwh: 2.9, coolingKwh: 0.4, idleKwh: 0.5 }, cooling: coolingDone, qcNote: "Lolos pada skenario contoh; massa baik belum dicatat." },
  { cycleId: "KLR-023", equipmentId: "SIM-PRESS-01", inputs: [hd("SIM-HD-A", 15)], energyPhases: { heatingKwh: 3.1, holdingKwh: 2.7, coolingKwh: 0.3, idleKwh: 0.5 }, cooling: coolingDone, qcNote: "Lolos pada skenario contoh; massa baik belum dicatat." },
  { cycleId: "KLR-022", equipmentId: "SIM-PRESS-01", inputs: [pp(16)], energyPhases: { heatingKwh: 3.6, holdingKwh: 3.2, coolingKwh: 0.4, idleKwh: 0.6 }, cooling: coolingDone, qcNote: "Tahan untuk pemeriksaan fisik; bukan penolakan otomatis." },
  { cycleId: "KLR-021", equipmentId: "SIM-PRESS-01", inputs: [hd("SIM-HD-B", 9, 60), pp(6, 40)], energyPhases: { heatingKwh: 3.3, holdingKwh: 2.8, coolingKwh: 0.4, idleKwh: 0.5 }, cooling: coolingDone, qcNote: "Lolos pada skenario contoh; massa baik ilustratif." },
  { cycleId: "KLR-020", equipmentId: "SIM-PRESS-01", inputs: [pp(14)], energyPhases: { heatingKwh: 3.5, holdingKwh: 3.0, coolingKwh: 0.4, idleKwh: 0.5 }, cooling: coolingDone, qcNote: "Lolos pada skenario contoh; massa baik ilustratif." },
  { cycleId: "KLR-019", equipmentId: "SIM-PRESS-01", inputs: [hd("SIM-HD-B", 15)], energyPhases: { heatingKwh: 3.2, holdingKwh: 2.9, coolingKwh: 0.3, idleKwh: 0.5 }, cooling: coolingDone, qcNote: "Tahan untuk pemeriksaan fisik; massa baik tidak tersedia." },
  { cycleId: "KLR-018", equipmentId: "SIM-PRESS-01", inputs: [hd("SIM-HD-B", 9, 60), pp(6, 40)], energyPhases: { heatingKwh: 3.3, holdingKwh: 2.9, coolingKwh: 0.4, idleKwh: 0.5 }, cooling: coolingDone, qcNote: "Lolos pada skenario contoh; massa baik ilustratif." },
];

export type DemoEmissionFactor = { kgCo2ePerKwh: number; basis: string; status: "SIMULATED - bukan faktor resmi" };
// Illustrative multiplier only; reporting needs a sourced, period-specific grid factor.
export const demoEmissionFactor: DemoEmissionFactor = {
  kgCo2ePerKwh: 0.7, basis: "Asumsi demonstrasi listrik, tanpa sumber wilayah atau periode",
  status: "SIMULATED - bukan faktor resmi",
};
export type Batch = { id: string; cycleIds: string[]; status: "SIMULATED - bukan batch produksi" };
export const batches: Batch[] = [
  { id: "SIM-BATCH-A", cycleIds: ["KLR-025", "KLR-024", "KLR-023"], status: "SIMULATED - bukan batch produksi" },
  { id: "SIM-BATCH-B", cycleIds: ["KLR-022", "KLR-019"], status: "SIMULATED - bukan batch produksi" },
  { id: "SIM-BATCH-C", cycleIds: ["KLR-021", "KLR-020", "KLR-018"], status: "SIMULATED - bukan batch produksi" },
];

export const energyByPhase = (phases: EnergyPhases): number =>
  phases.heatingKwh + phases.holdingKwh + phases.coolingKwh + phases.idleKwh;
export const demoEmissionsKg = (energyKwh: number): number => energyKwh * demoEmissionFactor.kgCo2ePerKwh;
export type BatchSummary = {
  batchId: string; cycleCount: number; energyKwh: number; inputKg: number;
  knownGoodKg: number; missingGoodMassCount: number; goodMassKg: number | null;
  secKwhPerKg: number | null; demoEmissionsKg: number;
};
// Partial known-good mass is not batch yield; SEC stays null until every cycle has good-mass data.
export const summarizeBatch = (batch: Batch): BatchSummary => {
  const rows = batch.cycleIds.map((id) => {
    const cycle = cycles.find((item) => item.id === id);
    const detail = cycleDetails.find((item) => item.cycleId === id);
    if (!cycle || !detail) throw new Error(`Unknown simulated cycle: ${id}`);
    return { cycle, detail };
  });
  const energyKwh = rows.reduce((sum, row) => sum + row.cycle.energy, 0);
  const inputKg = rows.reduce((sum, row) => sum + row.detail.inputs.reduce((mass, input) => mass + input.inputKg, 0), 0);
  const knownGoodKg = rows.reduce((sum, row) => sum + (row.cycle.massKg ?? 0), 0);
  const missingGoodMassCount = rows.filter((row) => row.cycle.massKg === null).length;
  const goodMassKg = missingGoodMassCount === 0 ? knownGoodKg : null;
  return {
    batchId: batch.id, cycleCount: rows.length, energyKwh, inputKg, knownGoodKg,
    missingGoodMassCount, goodMassKg,
    secKwhPerKg: goodMassKg !== null && goodMassKg > 0 ? energyKwh / goodMassKg : null,
    demoEmissionsKg: demoEmissionsKg(energyKwh),
  };
};
export const batchSummaries = batches.map(summarizeBatch);
