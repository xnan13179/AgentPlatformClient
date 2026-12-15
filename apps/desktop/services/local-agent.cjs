const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { validateProfile } = require('./center-profile.cjs');

function createLocalAgent({ profilePath = process.env.TRACEGRID_SERVER_PROFILE || process.env.TRACEGRID_AGENT_PROFILE || path.resolve(__dirname, '../../../../AgentPlatformServer/.local/client.json'), profileStore, fetcher = fetch } = {}) {
    let validation;
    const fingerprint = value => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
    async function loadProfile() {
        const stored = profileStore && await profileStore.load();
        if (stored) return stored;
        let raw;
        try { raw = JSON.parse(await fs.readFile(profilePath, 'utf8')); }
        catch { throw Error('请在设置中填写控制中心地址和访问令牌。'); }
        return validateProfile(raw);
    }
    async function request(route, body, timeout = 15000, candidate, method = body === undefined ? 'GET' : 'POST') {
        const profile = candidate || await loadProfile();
        const url = new URL(profile.url);
        const secure = url.protocol === 'https:' || url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname);
        if (profile.schemaVersion !== 1 || !secure ||
            url.username || url.password || url.search || url.hash || url.pathname !== '/' ||
            typeof profile.token !== 'string' || profile.token.length < 32)
            throw Error('控制中心配置无效，远程连接必须使用 HTTPS，本机仅允许回环 HTTP。');
        let response, data;
        try {
            response = await fetcher(url.origin + route, {
                method,
                headers: { Authorization: 'Bearer ' + profile.token, 'Content-Type': 'application/json' },
                ...(body === undefined ? {} : { body: JSON.stringify(body) }),
                signal: AbortSignal.timeout(timeout), redirect: 'error'
            });
            data = await response.json();
        } catch {
            throw Error('控制中心连接失败或超时，请确认服务已启动；已有记录保留。');
        }
        if (!response.ok) throw Error(typeof data?.error === 'string' ? data.error : '控制中心请求失败');
        return data;
    }
    const runPath = id => {
        if (typeof id !== 'string' || !/^[a-zA-Z0-9-]{1,100}$/.test(id)) throw Error('任务 ID 无效');
        return '/v1/runs/' + id;
    };
    async function candidateProfile(raw) {
        if (!raw || typeof raw !== 'object' || Object.keys(raw).some(key => !['url', 'token'].includes(key))) throw Error('连接设置无效');
        let previous;
        try { previous = await loadProfile(); } catch { /* First configuration. */ }
        return validateProfile({url: raw.url, token: raw.token || previous?.token});
    }
    return {
        connection: async () => { try { const value = await loadProfile(); return { url: value.url, configured: true }; } catch { return { url: 'http://127.0.0.1:8766', configured: false }; } },
        configureConnection: async raw => {
            if (!profileStore) throw Error('当前运行环境不支持保存连接设置');
            const candidate = await candidateProfile(raw);
            if (!validation || validation.hash !== fingerprint(candidate) || Date.now() > validation.expires) throw Error('请先检查当前填写的控制中心连接，成功后再保存。');
            const saved = await profileStore.save({url: candidate.url, token: candidate.token});
            validation = undefined;
            return saved;
        },
        testConnection: async raw => {
            validation = undefined;
            const candidate = await candidateProfile(raw);
            const result = await request('/v1/status', undefined, 15000, candidate);
            if (result?.schemaVersion !== 1 || !Array.isArray(result.agents) || !Array.isArray(result.capabilities) || !result.capabilities.includes('central-ai')) throw Error('该地址未返回兼容的 TraceGrid 控制中心信息，配置未保存。');
            validation = {hash: fingerprint(candidate), expires: Date.now() + 300000};
            return {ok: true, message: '连接成功，可以保存当前配置（5 分钟内有效）。'};
        },
        modelSettings: () => request('/v1/settings/model'),
        configureModel: body => request('/v1/settings/model', body),
        testModel: body => request('/v1/settings/model/test', body || {}, 390000),
        status: () => request('/v1/status'),
        start: body => request('/v1/runs', body),
        get: id => request(runPath(id)),
        list: () => request('/v1/runs'),
        remove: id => request(runPath(id), undefined, 15000, undefined, 'DELETE'),
        input: (id, interactionId, answer) => {
            if (typeof interactionId !== 'string' || !interactionId || interactionId.length > 100) throw Error('确认事项无效');
            if (typeof answer !== 'string' || !answer.trim() || answer.length > 4000) throw Error('请输入 1–4000 字的回答');
            return request(runPath(id) + '/input', { interactionId, answer: answer.trim() }, 400000);
        },
        command: (id, action) => {
            if (!['pause', 'resume', 'cancel'].includes(action)) throw Error('任务指令无效');
            return request(runPath(id) + '/commands', { action });
        },
        chat: (id, question, context = '') => {
            if (typeof question !== 'string' || !question.trim() || question.length > 4000) throw Error('提问长度无效');
            if (typeof context !== 'string' || context.length > 1000) throw Error('上下文长度无效');
            return request(runPath(id) + '/chat', { question, context }, 400000);
        }
    };
}
module.exports = { createLocalAgent };
