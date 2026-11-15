const test = require('node:test');
const assert = require('node:assert/strict');

test('chat dispatch adds a real background task and keeps the original conversation on reconciliation', async () => {
    const { applyChatTasks } = await import('../../../packages/workbench/src/platform/agent/chat-tasks.mjs');
    const origin = { id: 'session', messages: [{ id: 'question', role: 'user', text: '请体检本机' }],
        operations: [], remote: { runId: 'parent', revision: 1 } };
    const parent = { id: 'parent', revision: 2, status: 'completed', request: { analyze: true }, operations: [], summary: '', processed: 0, total: 0 };
    const child = { id: 'child', parentRunId: 'parent', revision: 1, status: 'running', operations: [],
        request: { mode: 'local', scope: '127.0.0.1/32', note: '请体检本机', analyze: true }, processed: 0, total: 1 };
    const turn = { run: parent, startedRuns: [child] };
    const sessions = applyChatTasks([origin], 'session', turn);
    assert.equal(sessions.length, 2);
    assert.equal(sessions[0].remote.runId, 'child');
    assert.equal(sessions[0].remote.status, 'running');
    assert.equal(sessions[0].scope, '127.0.0.1/32');
    assert.deepEqual(sessions[1].messages, origin.messages);
    const completed = { ...child, revision: 2, status: 'completed', summary: '体检结束，仍有待复核项', processed: 1 };
    const reconciled = applyChatTasks(sessions, 'session', { ...turn, startedRuns: [completed] });
    assert.equal(reconciled.length, 2);
    assert.equal(reconciled[0].remote.status, 'completed');
    assert.equal(reconciled[0].messages.at(-1).text, completed.summary);
    assert.deepEqual(origin.remote, { runId: 'parent', revision: 1 });
    const foreign = applyChatTasks([origin], 'session', { startedRuns: [{ ...child, parentRunId: 'another-parent' }] });
    assert.equal(foreign.length, 1);
});
