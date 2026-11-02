const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createLocalAgent } = require('../../../apps/desktop/services/local-agent.cjs');
const { registerAgentHandlers } = require('../../../apps/desktop/ipc/agent-handlers.cjs');

test('local agent bridge pins loopback, sends private token and rejects redirects and unsafe profiles', async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'tracegrid-agent-'));
    try {
        const profilePath = path.join(directory, 'profile.json');
        const token = 'fixture-token-not-a-real-secret-123456789';
        await fs.writeFile(profilePath, JSON.stringify({ schemaVersion: 1, url: 'http://127.0.0.1:18765', token }));
        const calls = [];
        const agent = createLocalAgent({ profilePath, fetcher: async (url, init) => {
            calls.push({ url, init });
            return { ok: true, json: async () => ({ name: 'fixture agent' }) };
        } });
        assert.deepEqual(await agent.status(), { name: 'fixture agent' });
        assert.equal(calls[0].url, 'http://127.0.0.1:18765/v1/status');
        assert.equal(calls[0].init.headers.Authorization, 'Bearer ' + token);
        assert.equal(calls[0].init.redirect, 'error');
        assert.throws(() => agent.get('../private'), /ID/);
        assert.throws(() => agent.command('fixture-1', 'shell'), /指令/);
        await fs.writeFile(profilePath, JSON.stringify({ schemaVersion: 1, url: 'https://example.com', token }));
        await assert.rejects(agent.status(), /回环/);
        assert.equal(calls.length, 1);
    } finally { await fs.rm(directory, { recursive: true, force: true }); }
});

test('agent IPC rejects foreign frames and exposes only bounded methods', async () => {
    const handlers = {}, calls = [];
    const frame = { url: 'file:///fixture/index.html' };
    const win = { webContents: { mainFrame: frame } };
    const agent = Object.fromEntries(['status', 'start', 'get', 'command', 'chat'].map(name => [name, (...args) => calls.push({ name, args })]));
    registerAgentHandlers({ ipcMain: { handle: (name, fn) => { handlers[name] = fn; } }, getWindow: () => win, entry: frame.url, agent });
    assert.throws(() => handlers['agent:status']({ sender: {}, senderFrame: frame }), /未授权/);
    assert.throws(() => handlers['agent:start']({ sender: win.webContents, senderFrame: { url: frame.url } }, {}), /未授权/);
    handlers['agent:command']({ sender: win.webContents, senderFrame: frame }, 'fixture-1', 'pause');
    assert.deepEqual(calls, [{ name: 'command', args: ['fixture-1', 'pause'] }]);
    assert.equal(Object.keys(handlers).length, 5);
});
