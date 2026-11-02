// Synthetic Agent HTTP fixture; no collectors or real model requests are invoked.
const { app } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
app.disableHardwareAcceleration();
const root = path.resolve('.local/agent-analysis-ui-' + Date.now());
fs.mkdirSync(root, { recursive: true });
app.setPath('userData', path.join(root, 'profile'));
const token = 'synthetic-agent-ui-token-'.repeat(3);
const requests = [];
const timeout = setTimeout(() => { console.error('Agent UI test timeout'); app.exit(1); }, 60000);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
function fixture(request) {
    const checks = ['防火墙配置文件状态', 'Defender 防护状态', '用户账户控制 UAC', '远程桌面与网络级身份验证', 'SMBv1 协议状态', '来宾账号状态', '本地账号口令要求', '补丁记录时效', '更新服务状态', '系统卷加密', '脚本块日志策略', '系统盘可用空间'].map((title, index) => ({
        id: 'check-' + index, title, status: index < 8 ? 'pass' : index < 10 ? 'review' : 'unknown',
        detail: index < 8 ? '观测到的配置满足本检查项条件；不代表整体安全。' : index < 10 ? '该配置需要结合组织策略复核。' : '当前执行权限未能取得有效记录。',
        recommendation: '保留原始证据，并按组织基线核查。', evidence: 'fixture-evidence-' + index
    }));
    const node = { id: 'host', name: 'SECURITY-WORKSTATION', ip: '127.0.0.1', type: '主机', x: 0, y: 0, risk: true, honey: false, services: [] };
    const operation = (index, fields) => ({ id: 'op-' + index, index, title: '体检记录', output: '', stage: 'health', source: 'UI synthetic fixture', evidence: 'fixture-1', change: {}, ...fields });
    const assessment = { nodeId: node.id, asset: node.name, ip: node.ip, coverage: 'host-baseline', checks, severity: 'medium', services: [],
        summary: '只读体检 12 项：通过 8 项、需复核 2 项、未检查 2 项。未执行漏洞验证。', findings: [], source: 'UI synthetic fixture' };
    return { id: 'fixture-run', revision: 1, status: 'completed', request, processed: 1, total: 1, summary: assessment.summary, error: '', evidence: [], operations: [
        operation(0, { title: '登记资产', stage: 'topology', change: { node } }), operation(1, { assessment }),
        operation(2, { title: 'AI 证据解读', output: '## 结论\n基于本任务证据，**两项配置需要复核**。未知项保持未知，不计为通过。\n## 下一步\n核查配置与组织策略的一致性，并补充缺少的检查证据。' })
    ] };
}
let snapshot;
const server = http.createServer(async (req, res) => {
    try {
        assert.equal(req.headers.authorization, 'Bearer ' + token);
        let raw = ''; for await (const chunk of req) raw += chunk;
        const body = raw ? JSON.parse(raw) : undefined;
        requests.push({ url: req.url, body });
        let result;
        if (req.url === '/v1/runs' && req.method === 'POST') result = snapshot = fixture(body);
        else if (req.url === '/v1/runs/fixture-run/chat') result = { text: '已直接分析现有证据，无需另行启用分析开关。' };
        else if (req.url === '/v1/runs/fixture-run') result = snapshot;
        else result = { schemaVersion: 1, name: 'Fixture Agent', version: 'test', modelConfigured: true, model: 'fixture' };
        res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(result));
    } catch (error) { res.writeHead(500); res.end(JSON.stringify({ error: error.message })); }
});
async function verify(win) {
    win.setSize(1680, 1020); win.webContents.setBackgroundThrottling(false);
    const run = code => win.webContents.executeJavaScript(code);
    async function until(code) { for (let i = 0; i < 200; i++) { if (await run(code)) return; await sleep(100); } throw Error('UI wait failed: ' + code); }
    await until(`!!document.querySelector('.mission-setup')`);
    assert.equal(await run(`!!document.querySelector('[aria-label="AI证据分析"]')`), false);
    await run(`document.querySelector('.mission-setup').requestSubmit()`);
    await until(`!!document.querySelector('.topology-workspace')`);
    assert.equal(requests.find(item => item.url === '/v1/runs').body.analyze, true);
    await run(`document.querySelector('#tab-report').click()`);
    await until(`document.querySelectorAll('.health-check').length === 12`);
    await run(`document.querySelector('[aria-label="扩大分析"]').click()`);
    await until(`!!document.querySelector('.analysis-expanded')`);
    assert.match(await run(`document.querySelector('.agent-insight').textContent`), /两项配置需要复核/);
    assert.equal(await run(`getComputedStyle(document.querySelector('.analysis-expanded .health-check-list')).gridTemplateColumns.split(' ').length`), 2);
    assert.equal(await run(`document.documentElement.scrollWidth > innerWidth`), false);
    await run(`document.querySelector('.analysis-expanded .health-check-evidence summary').click()`);
    assert.equal(await run(`document.querySelector('.analysis-expanded .health-check-evidence').open`), true);
    await sleep(250);
    fs.writeFileSync('.local/agent-analysis-redesign.png', (await win.webContents.capturePage()).toPNG());
    await run(`document.querySelector('[aria-label="还原分析"]').click()`);
    await sleep(150);
    fs.writeFileSync('.local/agent-analysis-sidebar.png', (await win.webContents.capturePage()).toPNG());
    // An old task persisted with analyze=false must still be able to ask the Agent.
    await run(`(() => { const sessions=JSON.parse(localStorage.getItem('honeyagent.mission.v1')); sessions[0].remote.analyze=false; localStorage.setItem('honeyagent.mission.v1',JSON.stringify(sessions)); })()`);
    await win.reload();
    await until(`!!document.querySelector('#tab-chat')`);
    await run(`document.querySelector('#tab-chat').click()`);
    await until(`!!document.querySelector('[aria-label="对话消息"]')`);
    await run(`(() => {const input=document.querySelector('[aria-label="对话消息"]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'直接分析这个任务');input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    await sleep(100);
    await run(`document.querySelector('[aria-label="发送对话消息"]').click()`);
    await until(`document.querySelector('.mission-chat').textContent.includes('已直接分析现有证据')`);
    assert.ok(requests.some(item => item.url.endsWith('/chat')));
    console.log('PASS: default Agent analysis, legacy task direct chat, coverage counts, responsive report, model insight and expandable evidence. All fixtures synthetic.');
}
app.on('browser-window-created', (_, win) => win.webContents.once('did-finish-load', async () => {
    try { await verify(win); clearTimeout(timeout); server.close(); app.exit(0); }
    catch (error) { console.error(error); clearTimeout(timeout); server.close(); app.exit(1); }
}));
server.listen(0, '127.0.0.1', () => {
    process.env.TRACEGRID_AGENT_PROFILE = path.join(root, 'client.json');
    fs.writeFileSync(process.env.TRACEGRID_AGENT_PROFILE, JSON.stringify({ schemaVersion: 1, url: 'http://127.0.0.1:' + server.address().port, token }));
    require('../apps/desktop/main.cjs');
});
