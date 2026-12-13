import type { FeedstockBatch, TelemetrySnapshot } from "@/types/kalora";

export type AdvisorPersona = "OPERATOR" | "SUPERVISOR";

export interface GuidanceResponse {
  headline: string;
  summary: string;
  actionSteps: string[];
  cautionNote: string;
  mode: string;
  model: string;
  promptVersion: string;
  inputHash: string;
  cached: boolean;
  fallbackUsed: boolean;
  ruleVersion: string;
  triage?: {
    needsPhysicalCheckProb: number;
    urgencyLevel: string;
    confidence: number;
    escalationBand: string;
  };
}

export interface AIProviderStatus {
  version: string;
  promptVersion: string;
  activeMode: string;
  typesafeConfigured: boolean;
  llmConfigured: boolean;
  llmModel: string;
  typesafeModel: string;
  deterministicFallback: boolean;
}

const API_BASE = (process.env.NEXT_PUBLIC_KALORA_API_URL ?? "/api/kalora").replace(/\/+$/, "");

export function isBackendLiveEnabled(): boolean {
  return process.env.NEXT_PUBLIC_KALORA_SSE === "true";
}

export function buildLocalFallbackGuidance(
  snapshot: TelemetrySnapshot,
  persona: AdvisorPersona
): GuidanceResponse {
  const { deltaTMax, coldestZoneId, hottestZoneId, coreCureIndex, activeBatch, cycleEnergyKwh } = snapshot;
  const scope2 = Number((cycleEnergyKwh * 0.85).toFixed(2));
  const isMoist = activeBatch.moistureStatus === "LEMBAP_VENTING";

  let headline = "Proses Stabil · Siap Lanjut SOP";
  const steps: string[] = [];

  if (deltaTMax > 14) {
    headline = "Tahan / Tolak · Gradien Tinggi";
    steps.push(`Periksa fisik papan dari potensi void/gosong (ΔTmax ${deltaTMax.toFixed(1)}°C antara Z${coldestZoneId} dan Z${hottestZoneId}).`);
    steps.push(`Cek elemen heater dan arus fasa di sekitar Zona Z${coldestZoneId}.`);
  } else if (isMoist) {
    headline = "Lakukan Venting Uap Air";
    steps.push(`Kadar air batch ${activeBatch.id} mencapai ${activeBatch.moisturePct}%; jalankan pelepas uap singkat sesuai SOP.`);
    steps.push(`Pantau laju naik suhu pada Zona Z${coldestZoneId}.`);
  } else if (deltaTMax > 12) {
    headline = "Tindakan Korektif · Periksa Z" + coldestZoneId;
    steps.push(`Selisih suhu ${deltaTMax.toFixed(1)}°C melampaui ambang contoh 12°C; verifikasi pembacaan Z${coldestZoneId} sebelum QC.`);
    steps.push("Pertimbangkan perpanjangan waktu tahan bila zona terpanas masih di bawah batas material.");
  } else {
    steps.push(`Core Cure Index ${coreCureIndex.toFixed(2)} dengan sebaran suhu terkendali (ΔTmax ${deltaTMax.toFixed(1)}°C).`);
    steps.push("Lanjutkan ke pendinginan clamp dan catat massa hasil baik untuk mengunci SEC.");
  }

  return {
    headline,
    summary: `Siklus ${snapshot.cycleId} (${snapshot.materialLabel}): zona terdingin Z${coldestZoneId}, zona terpanas Z${hottestZoneId}, estimasi Scope 2 ${scope2} kg CO₂e.`,
    actionSteps: persona === "OPERATOR" ? steps.slice(0, 2) : steps,
    cautionNote: "Mode pratinjau lokal; keputusan keselamatan & setelan mesin tetap mengikuti SOP operator.",
    mode: "DETERMINISTIC_FALLBACK",
    model: "kalora-deterministic-template",
    promptVersion: "kalora-guidance-v1",
    inputHash: "local-preview",
    cached: false,
    fallbackUsed: true,
    ruleVersion: "kalora-solver-v1.4",
  };
}

export async function requestAiGuidance(
  snapshot: TelemetrySnapshot,
  persona: AdvisorPersona,
  question = ""
): Promise<GuidanceResponse> {
  if (!isBackendLiveEnabled()) {
    return buildLocalFallbackGuidance(snapshot, persona);
  }
  try {
    const res = await fetch(`${API_BASE}/ai/explain`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        tenantId: "ROBRIES-SBY-01",
        machineId: snapshot.machineId,
        persona,
        question,
      }),
    });
    if (!res.ok) {
      return buildLocalFallbackGuidance(snapshot, persona);
    }
    return (await res.json()) as GuidanceResponse;
  } catch {
    return buildLocalFallbackGuidance(snapshot, persona);
  }
}

export async function fetchAiConfig(): Promise<AIProviderStatus | null> {
  if (!isBackendLiveEnabled()) return null;
  try {
    const res = await fetch(`${API_BASE}/ai/config`, { credentials: "include" });
    if (!res.ok) return null;
    return (await res.json()) as AIProviderStatus;
  } catch {
    return null;
  }
}

export async function syncQrBatchToBackend(
  batch: FeedstockBatch,
  actor?: { name: string; role: string }
): Promise<void> {
  if (!isBackendLiveEnabled()) return;
  try {
    await fetch(`${API_BASE}/batches/qr`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        machineId: "HP-ROBRIES-01",
        qrCode: batch.qrCode,
        supplier: batch.supplier,
        origin: batch.origin,
        hdpeRatio: batch.hdpeRatio,
        ppRatio: batch.ppRatio,
        weightKg: batch.weightKg,
        moisturePct: batch.moisturePct,
        regrindPct: batch.regrindPct,
        regrindCycles: batch.regrindCycles,
        actor: actor?.name,
        role: actor?.role,
      }),
    });
  } catch {
    // Non-blocking sync when backend is unreachable
  }
}
