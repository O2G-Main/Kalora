export type ZoneHealth = "OK" | "WARMING" | "OVERHEAT" | "OPEN";

export interface ZoneHistoryPoint {
  time: string;
  temp: number;
  dTdt: number;
}

export interface ThermalZone {
  id: number;
  label: string;
  position: string;
  temperature: number;
  targetTemp: number;
  dTdt: number;
  health: ZoneHealth;
  history: ZoneHistoryPoint[];
}

export type MachinePhase = "OPEN" | "CLAMPED" | "COOL_TRANSFER";

export type SupplyMode = "1-PHASE-LAB" | "3-PHASE-380V";

export interface PowerFeederPhase {
  phase: "L1" | "L2" | "L3";
  voltage: number;
  current: number;
  powerKw: number;
  powerFactor: number;
  energyKwh: number;
}

export interface PowerHistoryPoint {
  time: string;
  totalKw: number;
  avgPf: number;
  l1Kw: number;
  l2Kw: number;
  l3Kw: number;
}

export type GatewayConnectionStatus = "CONNECTED" | "RESYNCING" | "OFFLINE";

export interface GatewayHealth {
  deviceId: string;
  firmware: string;
  status: GatewayConnectionStatus;
  seq: number;
  ackSeq: number;
  bufferCapacityDays: number;
  bufferUsagePct: number;
  pendingPackets: number;
  lastSeenIso: string;
  staleSeconds: number;
  isStale: boolean;
  rssiDbm: number;
}

export type MoistureStatus = "KERING" | "LEMBAP_VENTING";

export interface FeedstockBatch {
  id: string;
  qrCode: string;
  supplier: string;
  origin: string;
  hdpeRatio: number;
  ppRatio: number;
  weightKg: number;
  moisturePct: number;
  moistureStatus: MoistureStatus;
  regrindPct: number;
  regrindCycles: number;
  scannedAt: string;
}

export type LineageStatus = "PASS" | "HOLD" | "PENDING";

export type ContextNodeType =
  | "FeedstockBatch"
  | "ShredPrepLot"
  | "PressCycle"
  | "CoolingStation"
  | "PolymerLot"
  | "CarbonPassport";

export interface ContextGraphNodeMetric {
  label: string;
  value: string;
}

export interface ContextGraphNode {
  id: string;
  type: ContextNodeType;
  title: string;
  subtitle: string;
  status: LineageStatus;
  timestamp: string;
  auditHash: string;
  metrics: ContextGraphNodeMetric[];
  note?: string;
}

export type AccessRole = "OPERATOR" | "TECHNICIAN" | "SUPERVISOR" | "AUDITOR";

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: AccessRole;
  tenantId: string;
  action: string;
  entityType: ContextNodeType | "Gateway" | "ThermalConfig";
  entityId: string;
  oldValue: string;
  newValue: string;
  reason: string;
  hash: string;
}

export interface TelemetryMLAssessment {
  available: boolean;
  modelVersion: string;
  predictedLabel: string;
  anomalyRiskProb: number;
  confidence: number;
  probabilities: Record<string, number>;
  cvAccuracy: number;
  cvMacroF1: number;
  domainDisclaimer: string;
}

export interface TelemetrySnapshot {
  cycleId: string;
  machineId: string;
  materialLabel: string;
  phase: MachinePhase;
  dwellSeconds: number;
  targetDwellSeconds: number;
  zoneCount: 4 | 8;
  zones: ThermalZone[];
  deltaTMax: number;
  coldestZoneId: number;
  hottestZoneId: number;
  supplyMode: SupplyMode;
  powerPhases: PowerFeederPhase[];
  powerHistory: PowerHistoryPoint[];
  totalPowerKw: number;
  cycleEnergyKwh: number;
  avgPowerFactor: number;
  coreCureIndex: number;
  gateway: GatewayHealth;
  activeBatch: FeedstockBatch;
  lineage: ContextGraphNode[];
  auditLogs: AuditLogEntry[];
  mlPrediction?: TelemetryMLAssessment;
}
