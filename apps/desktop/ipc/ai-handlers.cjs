const fs = require('node:fs');
const { makeRequest, consumeSSE } = require('../services/model-protocol.cjs');
const { parseModelEnv } = require('../services/credentials.cjs');
const BASE = 'https://api.siliconflow.cn/v1';
function registerAIHandlers({ ipcMain, dialog, getWindow, getCredentials, entry, requests }) {
    const config = () => getCredentials().config();
    function trusted(event) { if (!getWindow() || event.sender !== getWindow().webContents || event.senderFrame !== getWindow().webContents.mainFrame || event.senderFrame.url.split('#')[0] !== entry)
        throw Error('来源未授权。'); }
    function handle(name, fn) { ipcMain.handle(name, (event, ...args) => { trusted(event); return fn(event, ...args); }); }
    handle('ai:config', () => config());
    handle('ai:configure', async (_, v) => { await getCredentials().configure(v); return config(); });
    handle('ai:clear', async () => { for (const c of requests.values())
        c.abort(); await getCredentials().clear(); return config(); });
    handle('ai:import-env', async (_, remember = true) => {
        if (typeof remember !== 'boolean')
            throw Error('保存选项无效。');
        const selected = await dialog.showOpenDialog(getWindow(), { title: '选择本地服务端 .env', properties: ['openFile'], filters: [{ name: '环境配置', extensions: ['env'] }, { name: '所有文件', extensions: ['*'] }] });
        if (selected.canceled || !selected.filePaths[0])
            return config();
        let values;
        try {
            const file = selected.filePaths[0];
            if (fs.statSync(file).size > 16384)
                throw Error('large');
            values = parseModelEnv(fs.readFileSync(file, 'utf8'));
        }
        catch {
            throw Error('无法导入：请检查 .env 的密钥、模型 ID、格式和读取权限。');
        }
        await getCredentials().configure({ ...values, remember });
        return config();
    });
    handle('ai:models', async () => { const { key } = getCredentials().get(); if (!key)
        throw Error('请先保存 API Key。'); try {
        const r = await fetch(BASE + '/models?type=text&sub_type=chat', { headers: { Authorization: 'Bearer ' + key }, signal: AbortSignal.timeout(20000) });
        if (!r.ok)
            throw Error('HTTP ' + r.status);
        const j = await r.json();
        return (j.data || []).filter(x => typeof x.id === 'string').map(x => x.id).slice(0, 1000);
    }
    catch (e) {
        throw Error('读取模型列表失败：' + (e.message.startsWith('HTTP') ? e.message : '连接超时或网络不可用'));
    } });
    handle('ai:cancel', (_, id) => { requests.get(id)?.abort(); });
    handle('ai:chat', async (event, input) => {
        const { key, model } = getCredentials().get();
        if (!key || !model)
            throw Error('请先配置硅基流动密钥和模型。');
        if (requests.size)
            throw Error('已有回答正在生成，请先停止。');
        const payload = makeRequest(input, model), controller = new AbortController();
        requests.set(input.id, controller);
        const send = data => { if (!event.sender.isDestroyed())
            event.sender.send('ai:event', { id: input.id, ...data }); };
        const timeout = setTimeout(() => controller.abort('timeout'), 120000);
        try {
            const r = await fetch(BASE + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify(payload), signal: controller.signal });
            if (!r.ok) {
                const labels = { 401: '密钥无效或已失效', 403: '账号没有该模型权限', 402: '余额或额度不足', 404: '模型不存在，请核对 ID', 429: '请求频率或额度达到限制' };
                throw Error(labels[r.status] || '模型服务错误 HTTP ' + r.status);
            }
            if (!r.body)
                throw Error('模型服务没有返回内容。');
            await consumeSSE(r.body, delta => send({ delta }));
            send({ done: true });
        }
        catch (e) {
            send({ error: controller.signal.aborted ? (controller.signal.reason === 'timeout' ? '回答超时，请重试。' : '已停止生成。') : (e.message || '请求失败，请检查网络。'), done: true });
        }
        finally {
            clearTimeout(timeout);
            requests.delete(input.id);
        }
    });
}
module.exports = { registerAIHandlers };
