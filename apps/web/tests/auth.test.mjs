import assert from 'node:assert/strict';
import test from 'node:test';
import { authenticateDemoAccount, DEMO_ACCOUNTS } from '../src/lib/auth.ts';

test('demo accounts cover all 4 operational roles and reject invalid passwords', () => {
  const roles = new Set(DEMO_ACCOUNTS.map((a) => a.role));
  assert.deepEqual([...roles].sort(), ['AUDITOR', 'OPERATOR', 'SUPERVISOR', 'TECHNICIAN']);

  const ok = authenticateDemoAccount('SUPERVISOR@kalora.id', 'KaloraSupervisor!2026');
  assert.ok(ok);
  assert.equal(ok.user.role, 'SUPERVISOR');
  assert.equal(ok.user.tenantId, 'ROBRIES-SBY-01');
  assert.equal(ok.mode, 'DEMO_LOCAL');

  const bad = authenticateDemoAccount('supervisor@kalora.id', 'wrong-pass');
  assert.equal(bad, null);
});
