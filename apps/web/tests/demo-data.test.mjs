import assert from 'node:assert/strict';
import test from 'node:test';
import {
  batches, batchSummaries, cycleDetails, cycles, demoEmissionFactor,
  energyByPhase, equipment, materialLots, readings, sensors, summarizeBatch,
} from '../src/components/dashboard/sample-data.ts';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test('SIMULATED cycles preserve the original rows and carry distinct 8-sample Z3 series', () => {
  assert.equal(cycles.length, 8);
  assert.deepEqual(cycles.slice(0, 4).map(({ id, material, energy, quality, massKg, phase }) =>
    ({ id, material, energy, quality, massKg, phase })), [
    { id: 'KLR-025', material: 'HDPE', energy: 6.8, quality: 'Tahan', massKg: null, phase: 'Penahanan' },
    { id: 'KLR-024', material: 'HDPE / PP', energy: 7.2, quality: 'Lolos', massKg: null, phase: 'Selesai' },
    { id: 'KLR-023', material: 'HDPE', energy: 6.6, quality: 'Lolos', massKg: null, phase: 'Selesai' },
    { id: 'KLR-022', material: 'PP', energy: 7.8, quality: 'Tahan', massKg: null, phase: 'Selesai' },
  ]);
  assert.deepEqual(cycles[0].tempSeries, readings);
  assert.equal(new Set(cycles.map(c => c.id)).size, cycles.length);
  for (const c of cycles) {
    assert.equal(c.tempSeries.length, 8);
    assert.ok(c.tempSeries.every(Number.isFinite));
    assert.ok(c.massKg === null || (c.quality === 'Lolos' && c.massKg > 0));
  }
});

test('energy, lots, mass and equipment lineage reconcile per cycle', () => {
  assert.equal(cycleDetails.length, cycles.length);
  assert.equal(new Set(cycleDetails.map(d => d.cycleId)).size, cycles.length);
  for (const detail of cycleDetails) {
    const cycle = cycles.find(c => c.id === detail.cycleId);
    assert.ok(cycle);
    close(energyByPhase(detail.energyPhases), cycle.energy);
    assert.ok(equipment.some(e => e.id === detail.equipmentId));
    close(detail.inputs.reduce((n, i) => n + i.sharePercent, 0), 100);
    const inputKg = detail.inputs.reduce((n, i) => n + i.inputKg, 0);
    if (cycle.massKg !== null) assert.ok(cycle.massKg <= inputKg);
    for (const input of detail.inputs) {
      const lot = materialLots.find(l => l.id === input.lotId);
      assert.ok(lot);
      assert.equal(lot.polymer, input.polymer);
      close(input.inputKg / inputKg * 100, input.sharePercent);
    }
    assert.equal(detail.inputs.map(i => i.polymer).join(' / '), cycle.material);
  }
  for (const sensor of sensors) {
    assert.ok(equipment.some(e => e.id === sensor.equipmentId && e.sensorIds.includes(sensor.id)));
  }
});

test('three batch summaries derive only from linked rows, preserving unknown good mass', () => {
  assert.equal(batches.length, 3);
  assert.deepEqual(batchSummaries, batches.map(summarizeBatch));
  const ids = batches.flatMap(b => b.cycleIds);
  assert.equal(new Set(ids).size, cycles.length);
  assert.deepEqual(new Set(ids), new Set(cycles.map(c => c.id)));
  for (const [index, batch] of batches.entries()) {
    const rows = batch.cycleIds.map(id => cycles.find(c => c.id === id));
    assert.ok(rows.every(Boolean));
    const summary = batchSummaries[index];
    close(summary.energyKwh, rows.reduce((n, c) => n + c.energy, 0));
    close(summary.inputKg, batch.cycleIds.reduce((n, id) => n + cycleDetails.find(d => d.cycleId === id).inputs.reduce((m, i) => m + i.inputKg, 0), 0));
    close(summary.knownGoodKg, rows.reduce((n, c) => n + (c.massKg ?? 0), 0));
    assert.equal(summary.missingGoodMassCount, rows.filter(c => c.massKg === null).length);
    if (summary.missingGoodMassCount) {
      assert.equal(summary.goodMassKg, null);
      assert.equal(summary.secKwhPerKg, null);
    } else {
      close(summary.goodMassKg, summary.knownGoodKg);
      close(summary.secKwhPerKg, summary.energyKwh / summary.goodMassKg);
    }
    close(summary.demoEmissionsKg, summary.energyKwh * demoEmissionFactor.kgCo2ePerKwh);
  }
  assert.match(demoEmissionFactor.status, /SIMULATED/);
});
