const test = require('node:test');
const assert = require('node:assert/strict');

test('agent snapshots retain user chat, ignore stale and foreign runs and summarize terminal runs once', async () => {
    const { applyAgentRun } = await import('../../../packages/domain/mission/projection/remote.mjs');
    const session = { id: 's1', messages: [{ id: 'q1', role: 'user', text: 'hello' }], operations: [] };
    const run = { id: 'r1', revision: 2, status: 'running', request: { analyze: true }, operations: [], processed: 0, total: 3, summary: '', error: '' };
    const running = applyAgentRun(session, run);
    assert.equal(running.remote.runId, 'r1');
    assert.deepEqual(running.messages, session.messages);
    assert.equal(applyAgentRun(running, { ...run, revision: 1 }), running);
    assert.equal(applyAgentRun(running, { ...run, id: 'r2' }), running);
    const completed = applyAgentRun(running, { ...run, revision: 3, status: 'partial', summary: '采集部分完成；未验证漏洞' });
    assert.equal(completed.remote.status, 'partial');
    assert.equal(completed.awaitingApproval, false);
    assert.equal(completed.messages.length, 2);
    const repeated = applyAgentRun(completed, { ...run, revision: 3, status: 'partial', summary: '采集部分完成；未验证漏洞' });
    assert.equal(repeated.messages.length, 2);
    assert.deepEqual(repeated.operations, []);
});

test('failed network recovery updates the result without losing user messages or saved operations', async () => {
    const { applyAgentRun } = await import('../../../packages/domain/mission/projection/remote.mjs');
    const original = { id: 's1', messages: [{ id: 'q1', role: 'user', text: 'keep me' }], operations: [] };
    const run = { id: 'r1', revision: 1, status: 'failed', retryable: true, request: { mode: 'network' },
        operations: [{ id: 'preserved-op' }], processed: 12, total: 15, summary: '', error: 'failed at TLS' };
    const failed = applyAgentRun(original, run);
    assert.equal(failed.remote.retryable, true);
    const running = applyAgentRun(failed, { ...run, revision: 2, status: 'running', retryable: false, error: '' });
    assert.equal(running.status, 'running');
    assert.deepEqual(running.operations, run.operations);
    const done = applyAgentRun(running, { ...run, revision: 3, status: 'partial', retryable: false, error: '', summary: 'Recovered; some probes timed out' });
    assert.equal(done.messages.length, 2);
    assert.deepEqual(done.messages[0], original.messages[0]);
    assert.equal(done.messages[1].text, 'Recovered; some probes timed out');
    assert.equal(done.remote.retryable, false);
});
