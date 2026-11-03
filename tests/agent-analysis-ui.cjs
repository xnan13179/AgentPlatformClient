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
const markdownReply = '**结论：** 本次是只读检查。**建议按此顺序处理： **\n\n**核实 `NO.1` 账号。 **\n\n### 操作与证据对应\n\n- **操作 ID**：`fixture-op-1`\n- **建议**：复核防火墙。\n\n1. 检查配置\n2. 补充证据\n\n| 项目 | 状态 |\n| --- | --- |\n| TLS | 待复核 |\n\n```text\n**保留代码中的星号**\n```\n\n<script>window.markdownInjected=true</script>\n\n![外部图片](https://example.invalid/pixel.png)\n\n[危险链接](javascript:alert(1))';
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
        if (req.url === '/v1/runs' && req.method === 'POST') { result = snapshot = fixture(body); if (body.mode==='network') Object.assign(snapshot,{status:'running',phase:'analysis',processed:8,total:8}); }
        else if (req.url === '/v1/runs/fixture-run/chat') result = { text: markdownReply };
        else if (req.url === '/v1/runs/fixture-run/commands') {
            assert.equal(body.action, 'resume');
            Object.assign(snapshot, { revision: snapshot.revision + 1, status: 'running', error: '', retryable: false });
            result = snapshot;
        }
        else if (req.url === '/v1/runs/fixture-run') result = snapshot;
        else result = { schemaVersion: 1, name: 'Fixture Agent', version: 'test', modelConfigured: true, model: 'fixture', network: { available: true, maxAddresses: 16384, batchSize: 64, interfaces: [
            { name: 'LAN', ip: '172.26.233.34', cidr: '172.26.224.0/19', prefix: 19, defaultRoute: true, addresses: 8192, scanAllowed: true },
            { name: 'VM', ip: '192.168.20.1', cidr: '192.168.20.0/24', prefix: 24, defaultRoute: false, addresses: 256, scanAllowed: true }] } };
        res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(result));
    } catch (error) { res.writeHead(500); res.end(JSON.stringify({ error: error.message })); }
});
async function verify(win) {
    win.setSize(1680, 1020); win.webContents.setBackgroundThrottling(false); win.show(); win.setIgnoreMouseEvents(true);
    const run = code => win.webContents.executeJavaScript(code);
    async function until(code) { for (let i = 0; i < 200; i++) { if (await run(code)) return; await sleep(100); } throw Error('UI wait failed: ' + code); }
    await until(`!!document.querySelector('.mission-setup')`);
    assert.equal(await run(`!!document.querySelector('[aria-label="AI证据分析"]')`), false);
    await until(`document.querySelector('[aria-label="任务范围"]').value === '172.26.224.0/19'`);
    assert.equal(await run(`document.querySelector('[aria-label="采集方式"]').value`), 'network');
    assert.equal(await run(`document.querySelector('[aria-label="检查端口"]').value.split(',').length`), 32);
    assert.equal(await run(`document.querySelector('[aria-label="UDP设备发现"]').checked`), true);
    assert.equal(await run(`document.querySelector('[aria-label="DNS资源线索"]').checked`), true);
    assert.equal(await run(`Array.from(document.querySelectorAll('.setup-network-targets button')).find(button=>button.textContent==='172.26.224.0/19').disabled`), false);
    assert.equal(await run(`!!document.querySelector('[aria-label="本地演示"]') || !!document.querySelector('.setup-source')`), false);
    await run(`document.querySelector('[aria-label="检查单个IP 172.26.233.34"]').click()`);
    await until(`document.querySelector('[aria-label="任务范围"]').value==='172.26.233.34'`);
    assert.match(await run(`document.querySelector('.setup-scope-summary').textContent`), /只检查/);
    await run(`document.querySelector('[aria-label="扫描网段 172.26.224.0/19"]').click()`);
    await until(`document.querySelector('[aria-label="任务范围"]').value==='172.26.224.0/19'`);
    await run(`(() => {const select=document.querySelector('[aria-label="采集方式"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(select,'local');select.dispatchEvent(new Event('change',{bubbles:true}));})()`);
    await sleep(100);
    await run(`document.querySelector('.mission-setup').requestSubmit()`);
    await until(`!!document.querySelector('.topology-workspace')`);
    assert.equal(requests.find(item => item.url === '/v1/runs').body.analyze, true);
    await run(`document.querySelector('#tab-report').click()`);
    await until(`document.querySelectorAll('.health-check').length === 12`);
    await run(`document.querySelector('[aria-label="扩大分析"]').click()`);
    await until(`!!document.querySelector('.analysis-expanded')`);
    assert.match(await run(`document.querySelector('.agent-insight').textContent`), /两项配置需要复核/);
    assert.equal(await run(`document.querySelector('.agent-insight .agent-markdown strong').textContent`), '两项配置需要复核');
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
    await until(`document.querySelector('.mission-chat').textContent.includes('操作与证据对应')`);
    assert.ok(requests.some(item => item.url.endsWith('/chat')));
    assert.ok(await run(`!!document.querySelector('.mission-chat .agent-markdown h4') && !!document.querySelector('.mission-chat .agent-markdown ol') && !!document.querySelector('.mission-chat .agent-markdown table')`));
    assert.ok(await run(`Array.from(document.querySelectorAll('.mission-chat .agent-markdown strong')).some(node=>node.textContent==='建议按此顺序处理：')`));
    assert.equal(await run(`document.querySelector('.mission-chat .agent-markdown pre code').textContent.trim()`), '**保留代码中的星号**');
    assert.equal(await run(`!!document.querySelector('.mission-chat .agent-markdown script,.mission-chat .agent-markdown img,.mission-chat .agent-markdown a[href^="javascript:"]') || !!window.markdownInjected`), false);
    assert.equal(await run(`document.querySelector('.mission-chat .agent-markdown').textContent.includes('**结论')`), false);
    assert.ok(await run(`Array.from(document.querySelectorAll('.mission-chat .agent-markdown strong code')).some(node=>node.textContent==='NO.1')`));
    await run(`document.querySelector('[aria-label="展开对话"]').click()`);
    await sleep(150);
    await run(`document.querySelector('.mission-chat .chat-message:last-child').scrollIntoView({block:'start'})`);
    await sleep(150);
    fs.writeFileSync('.local/agent-markdown-fixed.png', (await win.webContents.capturePage()).toPNG());
    await run(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('新任务')).click()`);
    await until(`!!document.querySelector('.mission-setup')`);
    await run(`(() => {const select=document.querySelector('[aria-label="采集方式"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(select,'network');select.dispatchEvent(new Event('change',{bubbles:true}));})()`);
    await until(`!!document.querySelector('[aria-label="智能体检查需求"]')`);
    await until(`document.querySelector('[aria-label="任务范围"]').value==='172.26.224.0/19'`);
    await run(`(() => {const input=document.querySelector('[aria-label="智能体检查需求"]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'识别 Web 与 SSH，检查证书');input.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[aria-label="确认检查范围"]').click();})()`);
    await sleep(100);
    await run(`document.querySelector('.mission-setup').requestSubmit()`);
    await until(`!!document.querySelector('.topology-workspace')`);
    const network = requests.filter(item=>item.url==='/v1/runs').at(-1).body;
    assert.equal(network.mode, 'network'); assert.equal(network.scope,'172.26.224.0/19'); assert.equal(network.approved, true);
    assert.equal(network.ports.length, 32); assert.deepEqual(network.udpPorts, [137,1900,3702,5353]); assert.equal(network.reverseDns, true);
    await until(`document.querySelector('.run-state').textContent==='AI 分析中'`); assert.match(network.note,/Web/);
    Object.assign(snapshot, { revision: 2, status: 'failed', phase: 'collecting', processed: 12, total: 15,
        summary: '', error: 'TLS 检查中断；已有证据保留', retryable: true,
        progress: { tool: 'tls_certificate', label: 'TLS 证书与协议检查', completed: 0, total: 0 } });
    await until(`!!document.querySelector('[aria-label="重试失败步骤"]')`);
    assert.equal(await run(`document.querySelector('.run-state').classList.contains('failed')`), true);
    assert.match(await run(`document.querySelector('.session-item.active small').textContent`), /执行失败/);
    assert.equal(await run(`document.querySelector('.agent-run-progress').textContent.includes('0 / 0')`), false);
    await sleep(100);
    fs.writeFileSync('.local/agent-retry-failed.png', (await win.webContents.capturePage()).toPNG());
    await run(`document.querySelector('[aria-label="重试失败步骤"]').click()`);
    await until(`document.querySelector('.run-state').textContent==='采集中'`);
    assert.ok(requests.some(item => item.url.endsWith('/commands') && item.body.action === 'resume'));
    Object.assign(snapshot, { revision: 4, status: 'partial', phase: 'finished', processed: 15, summary: '检查已完成；部分探测超时', error: '' });
    await until(`document.querySelector('.run-state').textContent==='部分完成'`);
    assert.match(await run(`document.querySelector('.session-item.active small').textContent`), /部分完成/);
    assert.equal(await run(`!!document.querySelector('[aria-label="重试失败步骤"]')`), false);
    // A failure saved by an older client must reconcile with an externally recovered Agent run.
    await run(`(() => { const sessions=JSON.parse(localStorage.getItem('honeyagent.mission.v1')); sessions[0].remote.status='failed'; sessions[0].remote.revision=2; localStorage.setItem('honeyagent.mission.v1', JSON.stringify(sessions)); })()`);
    const getsBeforeReload = requests.filter(item => item.url === '/v1/runs/fixture-run').length;
    await win.reload();
    await until(`document.querySelector('.run-state')?.textContent==='部分完成'`);
    assert.ok(requests.filter(item => item.url === '/v1/runs/fixture-run').length > getsBeforeReload);
    console.log('PASS: shared Markdown, padded emphasis, code literal preservation, unsafe HTML/media blocking, legacy task direct chat, network plan submission and responsive report. All fixtures synthetic.');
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
