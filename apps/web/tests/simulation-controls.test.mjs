import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const aliases = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      return nextResolve(new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href, context);
    }
    return nextResolve(specifier, context);
  },
});
const { useTelemetry } = await import('../src/hooks/useTelemetry.ts');
aliases.deregister();

for (const [name, args] of [
  ['setZoneCount', [8]],
  ['setSupplyMode', ['1-PHASE-LAB']],
  ['setMachinePhase', ['OPEN']],
  ['simulateGatewayState', ['OFFLINE']],
  ['registerBatch', []],
]) {
  test(`${name} cannot mutate simulation state when demo is off`, () => {
    let renders = 0;
    function Probe() {
      renders += 1;
      const telemetry = useTelemetry({ demo: false });
      telemetry[name](...(name === 'registerBatch' ? [telemetry.snapshot.activeBatch] : args));
      return null;
    }
    assert.doesNotThrow(() => renderToStaticMarkup(createElement(Probe)));
    assert.equal(renders, 1, 'an offline callback must not dispatch a state update');
  });
}
