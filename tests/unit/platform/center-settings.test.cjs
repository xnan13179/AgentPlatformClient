const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { createCenterProfile } = require('../../../apps/desktop/services/center-profile.cjs');
const { createLocalAgent } = require('../../../apps/desktop/services/local-agent.cjs');

test('UI connection persists encrypted token, restores it and exposes only a redacted profile', async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'tracegrid-center-settings-'));
    const safeStorage = { isEncryptionAvailable: () => true,
        encryptString: value => Buffer.from(value.split('').reverse().join('')),
        decryptString: value => value.toString().split('').reverse().join('') };
    const token = 'fixture-token-never-real-'.repeat(3);
    try {
        const profileStore = createCenterProfile({ directory, safeStorage });
        const calls = [];
        const agent = createLocalAgent({ profilePath: path.join(directory, 'missing.json'), profileStore,
            fetcher: async (url, init) => { calls.push({ url, init }); return { ok: true, json: async () => ({ schemaVersion:1, agents:[], capabilities:['central-ai'] }) }; } });
        assert.equal((await agent.connection()).configured, false);
        await assert.rejects(agent.configureConnection({url:'https://center.example', token}), /先检查/);
        await agent.testConnection({url:'https://center.example', token});
        assert.deepEqual(await fs.readdir(directory), [], 'testing must not persist a draft');
        await assert.rejects(agent.configureConnection({url:'https://other.example', token}), /先检查/);
        const saved = await agent.configureConnection({ url: 'https://center.example', token });
        assert.equal(JSON.stringify(saved).includes(token), false);
        assert.equal((await fs.readFile(path.join(directory, 'center-connection.json'), 'utf8')).includes(token), false);
        assert.equal((await createCenterProfile({ directory, safeStorage }).load()).token, token);
        await agent.modelSettings();
        assert.equal(calls[0].url, 'https://center.example/v1/status');
        assert.equal(calls[0].init.headers.Authorization, 'Bearer ' + token);
        await agent.configureModel({ baseUrl: 'https://relay.example/v1', model: 'fixture', reasoning: 'high', apiKey: 'fixture-key' });
        assert.equal(calls[2].init.redirect, 'error');
        assert.equal(JSON.parse(calls[2].init.body).apiKey, 'fixture-key');
        await assert.rejects(agent.configureConnection({ url: 'http://remote.example', token }), /HTTPS/);
    } finally { await fs.rm(directory, { recursive: true, force: true }); }
});

test('connection never persists a plaintext token when OS credential storage is unavailable', async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'tracegrid-center-protection-'));
    try {
        const store = createCenterProfile({ directory, safeStorage: { isEncryptionAvailable: () => false } });
        await assert.rejects(store.save({ url: 'http://127.0.0.1:8766', token: 'fixture-token-'.repeat(4) }), /凭据/);
        assert.deepEqual(await fs.readdir(directory), []);
    } finally { await fs.rm(directory, { recursive: true, force: true }); }
});
