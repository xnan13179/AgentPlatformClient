const { test } = require('node:test');
const assert = require('node:assert/strict');

test('scan execution produces one final result instead of a message for every operation', async () => {
  const { startMission, advanceMission, approveStage, projectGraph } = await import('../../fixtures/mission/index.mjs');
  let session = startMission({ id: 'summary-fixture', status: 'draft', messages: [] }, '192.0.2.0/24', 'synthetic', 'start');
  while (session.status !== 'completed') {
    if (session.status === 'paused') session = approveStage(session, 'stage');
    session = advanceMission(session, '2026-10-13T00:00:00Z', 'message-' + session.completed);
    if (session.status !== 'completed') assert.equal(session.messages.length, 1);
  }
  assert.equal(session.completed, session.operations.length);
  assert.ok(session.operations.every(op => op.completedAt && op.evidence));
  assert.equal(session.messages.length, 2);
  const result = session.messages[1];
  assert.equal(result.kind, 'result');
  assert.match(result.text, /36 个观测资源、0 条未证实在线的地址记录、35 条观测关系/);
  assert.match(result.text, /待复核/);
  assert.match(result.text, /已有采集证据/);
  assert.match(result.text, /未执行的检查不作通过判断/);
  assert.equal(projectGraph(session.operations, session.completed - 1).nodes.length, 36);
});

test('legacy scan messages are omitted from the view without mutating stored records or genuine replies', async () => {
  const { createOperations, conversationMessages } = await import('../../fixtures/mission/index.mjs');
  const operations = createOperations('192.0.2.0/24');
  const op = operations[0], legacyText = op.title + '\n' + op.output + '\n证据：' + op.evidence;
  const session = { operations, messages: [
    { id: 'scan', role: 'assistant', text: legacyText },
    { id: 'question', role: 'user', text: legacyText },
    { id: 'reply', role: 'assistant', text: 'op-001 · ' + legacyText },
    { id: 'result', role: 'assistant', kind: 'result', text: '任务结果摘要' }
  ] };
  const saved = JSON.stringify(session);
  assert.deepEqual(conversationMessages(session).map(message => message.id), ['question', 'reply', 'result']);
  assert.equal(JSON.stringify(session), saved);
});
