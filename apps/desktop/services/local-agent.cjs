const fs = require('node:fs/promises');
const path = require('node:path');

function createLocalAgent({ profilePath = process.env.TRACEGRID_SERVER_PROFILE || process.env.TRACEGRID_AGENT_PROFILE || path.resolve(__dirname, '../../../../AgentPlatformServer/.local/client.json'), fetcher = fetch } = {}) {
    async function request(route, body, timeout = 15000) {
        let profile;
        try {
            profile = JSON.parse(await fs.readFile(profilePath, 'utf8'));
        } catch {
            throw Error('未找到控制中心配置，请先初始化 AgentPlatformServer，或设置 TRACEGRID_SERVER_PROFILE。');
        }
        const url = new URL(profile.url);
        const secure = url.protocol === 'https:' || url.protocol === 'http:' && url.hostname === '127.0.0.1';
        if (profile.schemaVersion !== 1 || !secure ||
            url.username || url.password || url.search || url.hash || url.pathname !== '/' ||
            typeof profile.token !== 'string' || profile.token.length < 32)
            throw Error('控制中心配置无效，远程连接必须使用 HTTPS，本机仅允许回环 HTTP。');
        let response, data;
        try {
            response = await fetcher(url.origin + route, {
                method: body === undefined ? 'GET' : 'POST',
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
    return {
        status: () => request('/v1/status'),
        start: body => request('/v1/runs', body),
        get: id => request(runPath(id)),
        list: () => request('/v1/runs'),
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
