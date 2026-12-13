import assert from 'node:assert/strict';
import test from 'node:test';
import { buildLocalFallbackGuidance } from '../src/lib/kalora-api.ts';

test('local fallback guidance grounds in deltaTMax and caps operator steps at 2', () => {
  const sampleSnapshot = {
    cycleId: 'KLR-025',
    machineId: 'HP-ROBRIES-01',
    materialLabel: 'HDPE 75% / PP 25%',
    phase: 'CLAMPED',
    dwellSeconds: 1140,
    targetDwellSeconds: 1500,
    zoneCount: 4,
    zones: [],
    deltaTMax: 13.9,
    coldestZoneId: 3,
    hottestZoneId: 1,
    supplyMode: '3-PHASE-380V',
    powerPhases: [],
    powerHistory: [],
    totalPowerKw: 14.71,
    cycleEnergyKwh: 6.8,
    avgPowerFactor: 0.9,
    coreCureIndex: 0.76,
    gateway: {
      deviceId: 'ESP32-S3-HP01',
      firmware: 'chainguard-v2.4.1',
      status: 'CONNECTED',
      seq: 4218,
      ackSeq: 4218,
      bufferCapacityDays: 7,
      bufferUsagePct: 4,
      pendingPackets: 0,
      lastSeenIso: '2026-12-08T05:52:00.000Z',
      staleSeconds: 1,
      isStale: false,
      rssiDbm: -61,
    },
    activeBatch: {
      id: 'FB-2026-089',
      qrCode: 'KLR:FB-2026-089:HDPE75-PP25:18.4KG',
      supplier: 'Bank Sampah Induk Surabaya',
      origin: 'Sidoarjo',
      hdpeRatio: 75,
      ppRatio: 25,
      weightKg: 18.4,
      moisturePct: 1.8,
      moistureStatus: 'KERING',
      regrindPct: 15,
      regrindCycles: 1,
      scannedAt: '2026-12-08T12:41:00+07:00',
    },
    lineage: [],
    auditLogs: [],
  };

  const res = buildLocalFallbackGuidance(sampleSnapshot, 'OPERATOR');
  assert.equal(res.mode, 'DETERMINISTIC_FALLBACK');
  assert.equal(res.fallbackUsed, true);
  assert.ok(res.actionSteps.length <= 2);
  assert.match(res.summary, /Z3/);
});
