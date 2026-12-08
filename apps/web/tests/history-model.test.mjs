import assert from 'node:assert/strict';
import test from 'node:test';
import {
  appendCycle,
  buildCompletedCycle,
  energyByPhase,
  nextCycleId,
  seedBatches,
  seedCycles,
  summarizeBatch,
} from '../src/lib/telemetry-history.ts';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test('seeded history produces eight completed cycles whose phase energy reconciles', () => {
  const cycles = seedCycles();
  assert.equal(cycles.length, 8);
  assert.equal(new Set(cycles.map((cycle) => cycle.id)).size, cycles.length);
  for (const cycle of cycles) {
    close(energyByPhase(cycle.detail.energyPhases), cycle.energyKwh);
    assert.ok(cycle.detail.inputs.length > 0);
    assert.ok(cycle.deltaTMax > 0);
    assert.ok(['Lolos', 'Tahan', 'Tolak'].includes(cycle.quality));
    assert.match(cycle.finishedAt, /^\d{2}:\d{2}:\d{2} WIB$/);
    assert.equal(cycle.coolingNote, cycle.detail.cooling.note);
    assert.equal(cycle.detail.cycleId, cycle.id);
  }
  const latest = cycles[0];
  assert.equal(latest.id, 'KLR-025');
  assert.deepEqual(latest.peakZoneTemps, { 1: 183, 2: 181, 3: 170, 4: 182 });
  assert.equal(latest.deltaTMax, 13);
  assert.equal(latest.quality, 'Tahan');
});

test('batch summaries compute SEC only when every linked cycle has good mass', () => {
  const cycles = seedCycles();
  const batches = seedBatches();
  assert.equal(batches.length, 3);
  const summaries = batches.map((batch) => summarizeBatch(batch, cycles));
  const complete = summaries.find((summary) => summary.batchId === 'SIM-BATCH-C');
  assert.ok(complete);
  assert.equal(complete.missingGoodMassCount, 0);
  assert.ok(complete.secKwhPerKg !== null);
  close(complete.goodMassKg, 14.2 + 12.8 + 13.5);
  close(complete.secKwhPerKg, complete.energyKwh / complete.goodMassKg);
  for (const summary of summaries.filter((item) => item.batchId !== 'SIM-BATCH-C')) {
    assert.ok(summary.missingGoodMassCount > 0);
    assert.equal(summary.goodMassKg, null);
    assert.equal(summary.secKwhPerKg, null);
  }
});

test('appending a completed cycle adds exactly one record and cannot duplicate it', () => {
  const cycles = seedCycles();
  const id = nextCycleId(cycles);
  assert.equal(id, 'KLR-026');
  const next = buildCompletedCycle({
    id,
    materialLabel: 'HDPE / PP',
    energyKwh: 6.4,
    peakZoneTemps: { 1: 181, 2: 180, 3: 172, 4: 180 },
    tempSeries: [38, 66, 94, 121, 143, 157, 168, 172],
    massKg: null,
    phase: 'Selesai',
    inputs: [{ lotId: 'SIM-HD-A', polymer: 'HDPE', sharePercent: 60, inputKg: 9 }],
    finishedAt: '13:10:00 WIB',
  });
  const appended = appendCycle(cycles, next);
  assert.equal(appended.length, cycles.length + 1);
  assert.equal(appended[0].id, 'KLR-026');
  close(energyByPhase(next.detail.energyPhases), 6.4);
  // A repeated completion signal for the same id is a no-op.
  assert.equal(appendCycle(appended, next).length, appended.length);
});
