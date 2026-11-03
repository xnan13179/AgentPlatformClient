const {test}=require('node:test');
const assert=require('node:assert/strict');
test('production mission exports only projections, cannot generate synthetic scans or import test fixtures',async()=>{
  const api=await import('../../../packages/domain/mission.mjs');
  assert.equal(api.createOperations,undefined);
  assert.equal(api.startMission,undefined);
  assert.equal(api.createInvestigation,undefined);
  const {dependencyViolation}=await import('../../../scripts/check-architecture.mjs');
  assert.ok(dependencyViolation('packages/workbench/src/runtime.ts','tests/fixtures/mission/index.mjs'));
});
