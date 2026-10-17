const { test } = require('node:test');
const assert = require('node:assert/strict');
const fixture = operations => ({ id: 'fixture', status: 'paused', awaitingApproval: true, completed: 0, operations, messages: [] });
test('topology construction combines discovery and links before waiting for health', async () => {
  const { startMission, advanceMission, projectGraph } = await import('../../../packages/domain/mission.mjs');
  let s = startMission({ id: 'new', status: 'draft' }, '192.0.2.0/24', 'fixture', 'start');
  assert.equal(s.status, 'running');
  while (s.status === 'running') s = advanceMission(s, '2026-10-13T01:00:00Z', 'msg-' + s.completed);
  assert.ok(s.operations.slice(0, s.completed).every(op => op.stage === 'topology'));
  assert.equal(s.operations[s.completed].stage, 'health');
  assert.equal(s.awaitingApproval, true);
  const graph = projectGraph(s.operations, s.completed - 1);
  assert.equal(graph.nodes.length, 36); assert.equal(graph.links.length, 35);
  assert.equal(advanceMission(s, 'later', 'no'), s);
});
test('single-step and per-stage authorization stop at boundaries and retain operation records', async () => {
  const { createOperations, advanceMission, approveStage, cancelStage } = await import('../../../packages/domain/mission.mjs');
  let s = fixture(createOperations('192.0.2.0/24'));
  assert.equal(advanceMission(s, 'now', 'msg'), s);
  const cancelled = cancelStage(s); assert.equal(cancelled.completed, 0); assert.deepEqual(cancelled.operations, s.operations);
  s = advanceMission(approveStage(s, 'once'), 'now', 'msg');
  assert.equal(s.completed, 1); assert.equal(s.status, 'paused');
  s = approveStage(s, 'stage'); const firstEnd = s.executionLimit;
  while (s.status === 'running') s = advanceMission(s, 'now', 'msg-' + s.completed);
  assert.equal(s.completed, firstEnd); assert.equal(s.operations[s.completed].stage, 'health'); assert.equal(s.messages.length, 0);
  let count = 1;
  while (s.status !== 'completed') {
    s = approveStage(s, 'stage'); const stage = s.operations[s.completed].stage;
    while (s.status === 'running') s = advanceMission(s, 'now', 'msg-' + s.completed);
    count++; if (s.status !== 'completed') assert.notEqual(s.operations[s.completed].stage, stage);
  }
  assert.equal(count, 4); assert.equal(s.completed, s.operations.length); assert.equal(s.awaitingApproval, false);
});
test('full workflow explicitly crosses stage boundaries and cancellation revokes it', async () => {
  const { createOperations, advanceMission, approveStage, cancelStage } = await import('../../../packages/domain/mission.mjs');
  const initial = fixture(createOperations('192.0.2.0/24'));
  let s = approveStage(initial, 'all'); assert.equal(s.runAll, true);
  for (let i = 0; i < 3; i++) s = advanceMission(s, 'now', 'm-' + i);
  const cancelled = cancelStage(s); assert.equal(cancelled.runAll, false); assert.equal(cancelled.completed, 3);
  assert.equal(advanceMission(cancelled, 'later', 'no'), cancelled); assert.deepEqual(cancelled.operations, s.operations);
  s = approveStage(cancelled, 'all'); while (s.status === 'running') s = advanceMission(s, 'now', 'm-' + s.completed);
  assert.equal(s.status, 'completed'); assert.equal(s.runAll, false); assert.equal(s.completed, s.operations.length);
  assert.equal(s.messages.filter(m => m.kind === 'result').length, 1);
});
test('legacy discovery records merge for execution without changing data and legacy runs stay bounded', async () => {
  const { createOperations, approveStage, advanceMission } = await import('../../../packages/domain/mission.mjs');
  const operations = createOperations('192.0.2.10').map((op, i) => ({ ...op, stage: i < 2 ? 'discovery' : op.stage }));
  const original = JSON.stringify(operations); let s = approveStage(fixture(operations), 'stage');
  while (s.status === 'running') s = advanceMission(s, 'now', 'm');
  assert.equal(s.operations[s.completed].stage, 'health'); assert.equal(JSON.stringify(operations), original);
  let legacy = { ...fixture(operations), status: 'running', executionLimit: undefined };
  while (legacy.status === 'running') legacy = advanceMission(legacy, 'now', 'm');
  assert.equal(legacy.status, 'paused'); assert.equal(legacy.operations[legacy.completed].stage, 'health');
  assert.equal(approveStage(legacy, 'invalid'), legacy);
});
test('risk findings and attack chain retain synthetic provenance, gaps and valid graph endpoints', async () => {
  const { createOperations, projectGraph } = await import('../../../packages/domain/mission.mjs');
  const ops = createOperations('192.0.2.0/24'), assessments = ops.flatMap(o => o.assessment ? [o.assessment] : []);
  assert.equal(assessments.length, 36);
  assert.ok(assessments.every(a => a.findings.every(f => f.evidence && f.recommendation && !f.verified && f.status === '待验证')));
  const first = ops.find(o => o.investigation).investigation; assert.equal(first.attribution, null); assert.equal(first.family, null);
  const result = ops.at(-1).investigation; assert.equal(result.chain.length, 6);
  assert.equal(result.attribution.conclusion, '身份未确认'); assert.equal(result.family.conclusion, '具体家族未归类');
  const graph = projectGraph(ops, ops.length - 1);
  assert.ok(result.chain.every(e => graph.nodes.some(n => n.ip === e.asset)));
  assert.ok(result.chain.every(e => [...graph.nodes,result.origin,result.destination].some(n => n.id === e.sourceNode) && [...graph.nodes,result.origin,result.destination].some(n => n.id === e.targetNode) && e.evidence.startsWith('SIM-')));
  assert.equal(new Set(result.chain.flatMap(e => [e.sourceNode, e.targetNode])).size, 5);
  const beforeTrace = ops.findIndex(op => op.stage === 'trace'); assert.ok(ops.slice(0, beforeTrace).every(op => !op.investigation));
});
