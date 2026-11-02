const fs = require('node:fs/promises');
const path = require('node:path');

function createLocalAgent({ profilePath = process.env.TRACEGRID_AGENT_PROFILE || path.resolve(__dirname, '../../../../AgentPlatformAgent/.local/client.json'), fetcher = fetch } = {}) {
    async function request(route, body, timeout = 15000) {
        let profile;
        try {
            profile = JSON.parse(await fs.readFile(profilePath, 'utf8'));
        } catch {
            throw Error('未找到本机 Agent 配置，请先在同级 AgentPlatformAgent 目录初始化并启动服务。');
        }
        const url = new URL(profile.url);
        if (profile.schemaVersion !== 1 || url.protocol !== 'http:' || url.hostname !== '127.0.0.1' ||
            url.username || url.password || url.search || url.hash || url.pathname !== '/' ||
            typeof profile.token !== 'string' || profile.token.length < 32)
            throw Error('本机 Agent 配置无效，只允许回环 HTTP 地址。');
        try {
            const response = await fetcher(url.origin + route, {
                method: body === undefined ? 'GET' : 'POST',
                headers: { Authorization: 'Bearer ' + profile.token, 'Content-Type': 'application/json' },
                ...(body === undefined ? {} : { body: JSON.stringify(body) }),
                signal: AbortSignal.timeout(timeout), redirect: 'error'
            });
            const data = await response.json();
            if (!response.ok) throw Error(typeof data.error === 'string' ? data.error : 'Agent 请求失败');
            return data;
        } catch (error) {
            if (error.message?.startsWith('Agent') || error.message?.includes('任务') || error.message?.includes('请求') || error.message?.includes('令牌'))
                throw error;
            throw Error('本机 Agent 连接失败或超时，请确认 Python 服务已启动；已有记录保留。');
        }
    }
    const runPath = id => {
        if (typeof id !== 'string' || !/^[a-zA-Z0-9-]{1,100}$/.test(id)) throw Error('任务 ID 无效');
        return '/v1/runs/' + id;
    };
    return {
        status: () => request('/v1/status'),
        start: body => request('/v1/runs', body),
        get: id => request(runPath(id)),
        command: (id, action) => {
            if (!['pause', 'resume', 'cancel'].includes(action)) throw Error('任务指令无效');
            return request(runPath(id) + '/commands', { action });
        },
        chat: (id, question) => {
            if (typeof question !== 'string' || !question.trim() || question.length > 4000) throw Error('提问长度无效');
            return request(runPath(id) + '/chat', { question }, 400000);
        }
    };
}
module.exports = { createLocalAgent };
