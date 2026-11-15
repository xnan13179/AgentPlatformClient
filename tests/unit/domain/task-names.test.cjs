const { test } = require('node:test');
const assert = require('node:assert/strict');

test('task captions use the immutable target or collector IP rather than a local-site label', async () => {
    const { agentTaskTitle } = await import('../../../packages/domain/mission/projection/names.mjs');
    const run = { siteName: '本机采集点', agentAddress: '10.2.0.2', agentNetwork: '10.2.0.0/24', request: { scope: '127.0.0.1/32', mode: 'local' } };
    assert.equal(agentTaskTitle(run), '10.2.0.2 · 主机体检');
    assert.equal(agentTaskTitle({ ...run, request: { scope: '10.1.0.0/24', mode: 'network' } }), '10.1.0.0/24 · 资源发现与体检');
    assert.equal(agentTaskTitle({ request: { scope: '127.0.0.1', mode: 'chat' } }).includes('本机采集点'), false);
});
