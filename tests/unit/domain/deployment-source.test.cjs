const { test } = require('node:test');
const assert = require('node:assert/strict');

test('deployment source uses observed topology and refuses an empty online run instead of copying demo assets', async () => {
  const { deploymentSourceSnapshot } = await import('../../../packages/workbench/src/task/state/deploymentSource.mjs');
  const saved = { label: '旧演示', demo: true, nodes: [{ id: 'demo' }], edges: [], warnings: [] };
  assert.equal(deploymentSourceSnapshot(saved, null), saved);
  const binding = { run: { plan: { executor: 'server' }, topology: {
    batches: [{ id: 'synthetic' }], raw: { version: 1, demo: false, label: '新观测', assets: [
      { id: 'observed', name: '合成资产', ip: '192.0.2.10', type: 'server', managed: true },
    ], neighbors: [], flows: [] },
  } } };
  const observed = deploymentSourceSnapshot(saved, binding);
  assert.equal(observed.label, '新观测');
  assert.deepEqual(observed.nodes.map(node => node.id), ['observed']);
  assert.equal(deploymentSourceSnapshot(saved, { run: { plan: { executor: 'server' } } }).nodes.length, 0);
});
