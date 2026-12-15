const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createLocalAgent } = require('../../../apps/desktop/services/local-agent.cjs');
const { registerAgentHandlers } = require('../../../apps/desktop/ipc/agent-handlers.cjs');

test('center bridge supports remote HTTPS, sends private token and rejects redirects and insecure profiles', async () => {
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
        await agent.chat('fixture-1', '请体检本机', '当前选中资产：192.168.1.10');
        assert.deepEqual(JSON.parse(calls[1].init.body), { question: '请体检本机', context: '当前选中资产：192.168.1.10' });
        assert.throws(() => agent.chat('fixture-1', '检查', 'x'.repeat(1001)), /上下文/);
        assert.throws(() => agent.get('../private'), /ID/);
        assert.throws(() => agent.command('fixture-1', 'shell'), /指令/);
        await fs.writeFile(profilePath, JSON.stringify({ schemaVersion: 1, url: 'https://example.com', token }));
        await agent.status();
        assert.equal(calls[2].url, 'https://example.com/v1/status');
        await fs.writeFile(profilePath, JSON.stringify({ schemaVersion: 1, url: 'http://example.com', token }));
        await assert.rejects(agent.status(), /HTTPS/);
        assert.equal(calls.length, 3);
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
    await handlers['agent:command']({ sender: win.webContents, senderFrame: frame }, 'fixture-1', 'pause');
    assert.deepEqual(calls, [{ name: 'command', args: ['fixture-1', 'pause'] }]);
    assert.deepEqual(Object.keys(handlers).sort(), ['agent:status', 'agent:start', 'agent:get', 'agent:list', 'agent:remove', 'agent:input', 'agent:command', 'agent:chat',
        'agent:connection', 'agent:configure-connection', 'agent:test-connection', 'agent:model-settings', 'agent:configure-model', 'agent:test-model'].sort());
});

test('HTTP validation details survive the bridge without being replaced by a connection error', async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'tracegrid-agent-error-'));
    try {
        const profilePath = path.join(directory, 'profile.json');
        await fs.writeFile(profilePath, JSON.stringify({ schemaVersion: 1, url: 'http://127.0.0.1:18765', token: 'fixture-token-'.repeat(4) }));
        const reason = '目标不在采集点当前网络中（10.236.194.0/24）。请刷新连接。';
        const agent = createLocalAgent({ profilePath, fetcher: async () => ({ ok: false, json: async () => ({ error: reason }) }) });
        await assert.rejects(agent.start({}), error => error.message === reason);
        const offline = createLocalAgent({ profilePath, fetcher: async () => { throw Error('private transport details'); } });
        await assert.rejects(offline.status(), error => error.message.includes('连接失败') && !error.message.includes('private transport'));
    } finally { await fs.rm(directory, { recursive: true, force: true }); }
});


test('expected chat errors cross IPC without Electron remote method wrappers', async () => {
    const handlers = {};
    const frame = {url:'file:///fixture/index.html'};
    const win = {webContents:{mainFrame:frame}};
    registerAgentHandlers({ipcMain:{handle:(name,fn)=>{handlers[name]=fn;}},getWindow:()=>win,entry:frame.url,
        agent:{chat:async()=>{throw Error('模型响应超时；已有采集结果保留。');}}});
    assert.deepEqual(await handlers['agent:chat']({sender:win.webContents,senderFrame:frame},'run','问题'),
        {__tracegridError:'模型响应超时；已有采集结果保留。'});
});
