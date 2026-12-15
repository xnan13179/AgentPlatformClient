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
        operation(2, { title: 'AI 证据解读', output: '## 结论\n基于本任务证据，**两项配置需要复核**。未知项保持未知，不计为通过。\n## 下一步\n核查配置与组织策略的一致性，并补充缺少的检查证据。' }),
        ...Array.from({length: 16}, (_, i) => operation(i + 3, { title: '独立协议检查 · ' + (i + 1), output: '已完成实际探测。', result: {
            status: '已记录', summary: '本次检查得到 2 个响应资源。', facts: [{label:'检查地址',value:'64'}],
            observations: ['10.2.0.2 · TCP/443：可连接'], limitations: ['无响应不等于设备不存在。']
        } }))
    ] };
}
let snapshot, chatTask, reportedNetwork, rejectStart = false;
let modelSettings = { baseUrl: 'https://relay.example/v1', model: 'fixture-model', reasoning: 'high',
    configured: true, keySource: 'settings-file', wireApi: 'responses', executionPolicy: 'ai-required' };
const server = http.createServer(async (req, res) => {
    try {
        assert.equal(req.headers.authorization, 'Bearer ' + token);
        let raw = ''; for await (const chunk of req) raw += chunk;
        const body = raw ? JSON.parse(raw) : undefined;
        requests.push({ url: req.url, body });
        let result;
        if (req.url === '/v1/runs' && req.method === 'POST') {
            if (rejectStart) {
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: '目标不在采集点当前网络中（10.236.194.0/24）。请刷新连接。' }));
                return;
            }
            result = snapshot = fixture(body);
            if (body.mode==='network') {
                Object.assign(snapshot,{status:'running',phase:'analysis',processed:8,total:8,
                    discoveryReport: {responded: 31, candidates: 6, scope: body.scope, note: '本次响应与缓存线索分别统计。',
                        verification: {no_response:2,limited:2,not_checked:2,pending:0},
                        tools: [{tool:'tcp_connect',records:1,addressesWithRecords:1,states:{completed:1}}]}});
                snapshot.operations[0].change.node.observationState = 'responded';
                for (let i=0;i<36;i++) {
                    const state = ['no_response','limited','not_checked'][Math.floor((i-30)/2)];
                    const verification = i<30 ? undefined : {state,summary:state==='no_response'?'已执行补充探测，本次未收到响应。':state==='limited'?'部分协议未能完成。':'缺少补充复核记录。'};
                    snapshot.operations.push({id:'network-op-'+i,index:snapshot.operations.length,title:'合成发现记录',stage:'topology',output:'',source:'UI synthetic fixture',change:{node:{
                        id:'network-host-'+i,name:'10.0.0.'+(i+1),ip:'10.0.0.'+(i+1),type:'主机',x:0,y:0,risk:false,honey:false,services:[],
                        observationState:i<30?'responded':'candidate',groupKey:'已响应资源',verification,discoveryMethods:i<30?['tcp_connect']:['neighbor_inventory']
                    }}});
                }
                if (body.agentIds?.length === 2) result = { ...snapshot, relatedRuns: [{ ...snapshot, id: 'fixture-site-b', siteName: '实验室', agentId: 'b', siteId: 'lab', parentRunId: snapshot.id, status: 'running', phase: 'queued', operations: [], summary: '' }] };
            }
        }
        else if (req.url === '/v1/runs') result = { runs: snapshot ? [snapshot] : [] };
        else if (req.url === '/v1/runs/fixture-site-b') result = { ...snapshot, id: 'fixture-site-b', siteName: '实验室', agentId: 'b', status: 'running', phase: 'queued', operations: [], summary: '' };
        else if (req.url === '/v1/runs/fixture-run/chat') {
            if (body.question === '测试模型失败') { res.writeHead(502,{'Content-Type':'application/json'}); res.end(JSON.stringify({error:'模型响应超时；已有采集结果保留。'})); return; }
            if (body.question === '请扫描 192.168.50.0/24 并体检') {
                chatTask = { ...fixture({ ...snapshot.request, mode: 'network', scope: '192.168.50.0/24', note: body.question }),
                    id: 'fixture-chat-task', parentRunId: 'fixture-run', revision: 1, status: 'running', phase: 'collecting', processed: 0, summary: '', operations: [] };
                snapshot.revision++;
                result = { text: '后台发现与体检任务已启动。', run: snapshot, startedRuns: [chatTask] };
            } else result = { text: markdownReply };
        }
        else if (req.url === '/v1/runs/fixture-chat-task') result = chatTask;
        else if (req.url === '/v1/runs/fixture-run/commands') {
            assert.equal(body.action, 'resume');
            Object.assign(snapshot, { revision: snapshot.revision + 1, status: 'running', error: '', retryable: false });
            result = snapshot;
        }
        else if (req.url === '/v1/runs/fixture-run') result = snapshot;
        else if (req.url === '/v1/settings/model') {
            if (body) modelSettings = { baseUrl: body.baseUrl, model: body.model, reasoning: body.reasoning,
                configured: !body.clearApiKey, keySource: 'settings-ui', wireApi: 'responses', executionPolicy: 'ai-required' };
            result = modelSettings;
        }
        else if (req.url === '/v1/settings/model/test') result = {ok:true, validationToken:'fixture-validation-token', message:'模型连接与工具调用检查成功，可以保存。'};
        else result = { schemaVersion: 1, name: 'Fixture Center', capabilities:['central-ai'], version: 'test', modelConfigured: true, model: 'fixture', agents: [
            { id: 'a', name: '办公室', siteId: 'office', networkId: 'lan', online: true, allowedScopes: ['172.26.224.0/19'] },
            { id: 'b', name: '实验室', siteId: 'lab', networkId: 'lan', online: false, allowedScopes: ['172.26.224.0/19'] }
        ], network: reportedNetwork || { available: true, maxAddresses: 16384, batchSize: 64, interfaces: [
            { name: 'LAN', ip: '172.26.233.34', cidr: '172.26.224.0/19', prefix: 19, defaultRoute: true, addresses: 8192, scanAllowed: true },
            { name: 'VM', ip: '192.168.20.1', cidr: '192.168.20.0/24', prefix: 24, defaultRoute: false, addresses: 256, scanAllowed: true }] } };
        if (result.agents) result.agents.forEach(agent => { agent.network = result.network; agent.networkTools = [];
            agent.allowedScopes = result.network.interfaces.map(item => item.cidr); agent.scopeSource = 'agent-interfaces'; });
        res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(result));
    } catch (error) { res.writeHead(500); res.end(JSON.stringify({ error: error.message })); }
});
async function verify(win) {
    win.setSize(1680, 1020); win.webContents.setBackgroundThrottling(false); win.show(); win.setIgnoreMouseEvents(true);
    const run = async code => {
        try { return await win.webContents.executeJavaScript(code); }
        catch (error) { throw Error(error.message + '\nRenderer script: ' + code); }
    };
    async function until(code) { for (let i = 0; i < 200; i++) { if (await run(code)) return; await sleep(100); } throw Error('UI wait failed: ' + code); }
    await until(`!!document.querySelector('.mission-setup')`);
    // Settings use the real desktop bridge and a synthetic center; no model or network probe runs.
    await run(`document.querySelector('[aria-label="设置"]').click()`);
    await until(`document.querySelector('[aria-label="模型名称"]')?.value==='fixture-model'`);
    assert.equal(await run(`document.querySelector('[aria-label="模型 API Key"]').type`), 'password');
    assert.equal(await run(`document.querySelector('[aria-label="模型 API Key"]').value`), '');
    assert.equal(await run(`Array.from(document.querySelectorAll('.settings-dialog button')).find(b=>b.textContent==='保存控制中心设置').disabled`), true);
    await run(`Array.from(document.querySelectorAll('.settings-dialog button')).find(b=>b.textContent==='检查控制中心连接').click()`);
    await until(`document.querySelector('.settings-dialog').textContent.includes('连接成功')`);
    await run(`Array.from(document.querySelectorAll('.settings-dialog button')).find(b=>b.textContent==='保存控制中心设置').click()`);
    await until(`document.querySelector('.settings-dialog').textContent.includes('已保存验证通过的控制中心')`);
    await until(`!!document.querySelector('[aria-label="模型名称"]')`);
    await run(`(() => {for (const [label,value] of [['模型名称','fixture-updated'],['模型 API Key','fixture-model-key']]) {const input=document.querySelector('[aria-label="'+label+'"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));}})()`);
    await sleep(100);
    assert.equal(await run(`Array.from(document.querySelectorAll('.settings-dialog button')).find(b=>b.textContent==='保存模型设置').disabled`), true);
    await run(`Array.from(document.querySelectorAll('.settings-dialog button')).find(b=>b.textContent==='检查模型连接').click()`);
    await until(`document.querySelector('.settings-dialog').textContent.includes('模型连接与工具调用检查成功')`);
    assert.equal(requests.filter(item=>item.url==='/v1/settings/model'&&item.body).length, 0);
    assert.equal(requests.filter(item=>item.url==='/v1/settings/model/test').at(-1).body.model, 'fixture-updated');
    await run(`Array.from(document.querySelectorAll('.settings-dialog button')).find(b=>b.textContent==='保存模型设置').click()`);
    await until(`document.querySelector('.settings-dialog').textContent.includes('已保存验证通过的模型配置')`);
    assert.equal(requests.filter(item=>item.url==='/v1/settings/model'&&item.body).at(-1).body.model, 'fixture-updated');
    assert.equal(requests.filter(item=>item.url==='/v1/settings/model'&&item.body).at(-1).body.apiKey, 'fixture-model-key');
    assert.equal(await run(`document.querySelector('[aria-label="模型 API Key"]').value`), '');
    assert.equal(await run(`document.querySelector('.settings-dialog').textContent.includes('fixture-model-key')`), false);
    assert.equal(await run(`Array.from(document.querySelectorAll('.settings-dialog button')).find(b=>b.textContent==='保存模型设置').disabled`), true);
    assert.equal(requests.some(item=>item.url==='/v1/runs'&&item.body), false);
    assert.equal(await run(`document.querySelector('.settings-dialog').scrollWidth>document.querySelector('.settings-dialog').clientWidth`), false);
    await run(`document.querySelector('[aria-label="模型名称"]').scrollIntoView({block:'center'})`);
    await sleep(100);
    fs.writeFileSync(path.join(root,'agent-settings.png'), (await win.webContents.capturePage()).toPNG());
    await run(`document.querySelector('[aria-label="关闭设置"]').click()`);
    await until(`!document.querySelector('.settings-dialog')`);
    assert.equal(await run(`!!document.querySelector('[aria-label="AI证据分析"]')`), false);
    await until(`document.querySelector('.setup-network-targets button[aria-pressed=true] strong')?.textContent === '172.26.224.0/19'`);
    assert.equal(await run(`document.querySelector('[aria-label="采集方式"]').value`), 'network');
    assert.equal(await run(`document.querySelectorAll('.setup-network-targets button').length`), 2);
    assert.equal(await run(`!!document.querySelector('[aria-label="本地演示"]') || !!document.querySelector('.setup-source')`), false);
    await run(`document.querySelector('[aria-label="检查单个IP 172.26.233.34"]').click()`);
    await until(`document.querySelector('.setup-network-targets button[aria-pressed=true] strong')?.textContent==='172.26.233.34'`);
    assert.equal(await run(`!!document.querySelector('.setup-discovery-options') || !!document.querySelector('[aria-label="检查端口"]')`), false);
    await run(`document.querySelector('[aria-label="扫描网段 172.26.224.0/19"]').click()`);
    await until(`document.querySelector('.setup-network-targets button[aria-pressed=true] strong')?.textContent==='172.26.224.0/19'`);
    await run(`(() => {const select=document.querySelector('[aria-label="采集方式"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(select,'local');select.dispatchEvent(new Event('change',{bubbles:true}));})()`);
    await sleep(100);
    await run(`document.querySelector('.mission-setup').requestSubmit()`);
    await until(`!!document.querySelector('.topology-workspace')`);
    assert.equal(requests.find(item => item.url === '/v1/runs' && item.body).body.analyze, true);
    assert.deepEqual(requests.find(item => item.url === '/v1/runs' && item.body).body.agentIds, ['a']);
    // Evidence expands where clicked, without rewinding the graph or scrolling back to the top.
    await until(`document.querySelectorAll('.timeline-operation').length===19`);
    assert.equal(await run(`Array.from(document.querySelectorAll('.timeline-event-meta small')).some(node=>node.textContent.includes('op-'))`), false);
    await run(`Array.from(document.querySelectorAll('.timeline-operation')).at(-1).scrollIntoView({block:'center'})`);
    const beforeEvidence = await run(`document.querySelector('.inspector-content').scrollTop`);
    await run(`Array.from(document.querySelectorAll('.timeline-operation')).at(-1).click()`);
    await until(`!!document.querySelector('.operation-evidence')`);
    assert.ok(await run(`document.querySelector('.operation-evidence').parentElement.querySelector('.timeline-operation').getAttribute('aria-expanded')==='true'`));
    assert.ok(await run(`document.querySelector('.operation-evidence').textContent.includes('10.2.0.2')`));
    assert.equal(await run(`getComputedStyle(document.querySelector('.operation-evidence dl')).gridTemplateColumns.split(' ').length`), 1);
    assert.ok(await run(`document.querySelector('.operation-evidence dd').getBoundingClientRect().height < 25`));
    assert.equal(await run(`!!document.querySelector('.operation-details,.latest-button')`), false);
    assert.ok((await run(`document.querySelector('.inspector-content').scrollTop`)) >= beforeEvidence - 2);
    await run(`document.querySelector('.operation-evidence').scrollIntoView({block:'nearest'})`);
    await sleep(100);
    fs.writeFileSync(path.join(root, 'inline-evidence.png'), (await win.webContents.capturePage()).toPNG());
    await run(`document.querySelector('[aria-label="关闭证据说明"]').click()`);
    await until(`!document.querySelector('.operation-evidence')`);
    await run(`document.querySelector('#tab-report').click()`);
    await until(`document.querySelectorAll('.health-check').length === 12`);
    await run(`document.querySelector('[aria-label="扩大分析"]').click()`);
    await until(`!!document.querySelector('.analysis-expanded')`);
    await run(`Array.from(document.querySelectorAll('.analysis-expanded .analysis-tabs button')).find(button=>button.textContent.includes('整体分析')).click()`);
    assert.match(await run(`document.querySelector('.agent-insight').textContent`), /两项配置需要复核/);
    assert.equal(await run(`document.querySelector('.agent-insight .agent-markdown strong').textContent`), '两项配置需要复核');
    await run(`Array.from(document.querySelectorAll('.analysis-expanded .analysis-tabs button')).find(button=>button.textContent.includes('体检分析')).click()`);
    assert.equal(await run(`!!document.querySelector('.analysis-summary .analysis-hero')`),true);
    assert.equal(await run(`!!document.querySelector('.assessment-detail .analysis-hero,.assessment-detail .risk-metrics')`),false);
    assert.ok(await run(`(() => {const p=document.querySelector('.analysis-expanded');return p.querySelector('.analysis-summary').getBoundingClientRect().bottom<=p.querySelector('.assessment-grid').getBoundingClientRect().top+1;})()`));
    assert.equal(await run(`getComputedStyle(document.querySelector('.analysis-expanded .health-check-list')).gridTemplateColumns.split(' ').length`), 2);
    assert.equal(await run(`document.documentElement.scrollWidth > innerWidth`), false);
    await run(`document.querySelector('.analysis-expanded .health-check-evidence summary').click()`);
    assert.equal(await run(`document.querySelector('.analysis-expanded .health-check-evidence').open`), true);
    await sleep(250);
    fs.writeFileSync('.local/agent-analysis-redesign.png', (await win.webContents.capturePage()).toPNG());
    await run(`document.querySelector('[aria-label="还原分析"]').click()`);
    await sleep(150);
    fs.writeFileSync('.local/agent-analysis-sidebar.png', (await win.webContents.capturePage()).toPNG());
    // Long asset lists and the selected report scroll independently in both layouts.
    const baseAssessment = snapshot.operations.find(op=>op.assessment).assessment;
    const extraAssessments = Array.from({length:40},(_,i)=>({id:'many-op-'+i,index:snapshot.operations.length+i,
        title:'体检记录',stage:'health',output:'',source:'UI synthetic fixture',change:{},
        assessment:{...baseAssessment,nodeId:'many-host-'+i,asset:'TEST-HOST-'+i,ip:'192.0.2.'+(i+1)}}));
    snapshot.operations.push(...extraAssessments); snapshot.revision++;
    await run(`(() => { const sessions=JSON.parse(localStorage.getItem('honeyagent.mission.v1')); const s=sessions.find(s=>s.remote?.runId==='fixture-run'); s.operations.push(...${JSON.stringify(extraAssessments)}); s.completed=s.operations.length; s.remote.revision=${snapshot.revision}; localStorage.setItem('honeyagent.mission.v1',JSON.stringify(sessions)); })()`);
    await win.reload();
    await until(`!!document.querySelector('#tab-report')`);
    await run(`document.querySelector('#tab-report').click()`);
    await until(`document.querySelectorAll('.asset-assessments button').length===41`);
    for (const expanded of [false,true]) {
        if(expanded) await run(`document.querySelector('[aria-label="扩大分析"]').click()`);
        await until(`(document.querySelector('.analysis-expanded')||document.querySelector('.analysis-panel')).querySelectorAll('.asset-assessments button').length===41`);
        await run(`(() => {const nav=(document.querySelector('.analysis-expanded')||document.querySelector('.analysis-panel')).querySelector('.asset-assessments'); nav.scrollTop=nav.scrollHeight; const detail=(document.querySelector('.analysis-expanded')||document.querySelector('.analysis-panel')).querySelector('.assessment-detail'); detail.scrollTop=detail.scrollHeight; Array.from(nav.querySelectorAll('button')).at(-1).click();})()`);
        await until(`(document.querySelector('.analysis-expanded')||document.querySelector('.analysis-panel')).querySelector('.assessment-title h3')?.textContent==='TEST-HOST-39'`);
        assert.ok(await run(`(document.querySelector('.analysis-expanded')||document.querySelector('.analysis-panel')).querySelector('.asset-assessments').scrollTop>0`));
        assert.equal(await run(`(document.querySelector('.analysis-expanded')||document.querySelector('.analysis-panel')).querySelector('.assessment-detail').scrollTop`),0);
        assert.ok(await run(`(() => {const t=(document.querySelector('.analysis-expanded')||document.querySelector('.analysis-panel')).querySelector('.assessment-title').getBoundingClientRect(),p=document.querySelector('.analysis-panel').getBoundingClientRect();return t.top>=p.top && t.bottom<=p.bottom;})()`));
        assert.equal(await run(`(document.querySelector('.analysis-expanded')||document.querySelector('.analysis-panel')).querySelector('.analysis-health-scroll').scrollTop`),0);
        assert.equal(await run(`(document.querySelector('.analysis-expanded')||document.querySelector('.analysis-panel')).querySelector('.analysis-hero-total strong').textContent`),'41');
        const overviewBounds = await run(`(() => {const p=document.querySelector('.analysis-expanded')||document.querySelector('.analysis-panel');return {bottom:p.querySelector('.analysis-summary').getBoundingClientRect().bottom,top:p.querySelector('.assessment-grid').getBoundingClientRect().top};})()`);
        assert.ok(overviewBounds.bottom <= overviewBounds.top + 1, JSON.stringify(overviewBounds));
        await sleep(80);
        fs.writeFileSync(path.join(root,expanded?'analysis-many-expanded.png':'analysis-many-sidebar.png'),(await win.webContents.capturePage()).toPNG());
        if(expanded) await run(`document.querySelector('[aria-label="还原分析"]').click()`);
    }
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
    await run(`(() => {const input=document.querySelector('[aria-label="对话消息"]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'测试模型失败');input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    await sleep(80);
    await run(`document.querySelector('[aria-label="发送对话消息"]').click()`);
    await until(`document.querySelector('.mission-chat').textContent.includes('暂时无法回答')`);
    assert.equal(await run(`document.querySelector('.mission-chat').textContent.includes('Error invoking remote method')`),false);
    assert.equal(await run(`!!document.querySelector('.chat-thinking')`),false);
    // Chat-dispatched collection becomes an independent task without losing this conversation.
    await run(`(() => {const input=document.querySelector('[aria-label="对话消息"]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'请扫描 192.168.50.0/24 并体检');input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    await sleep(100);
    await run(`document.querySelector('[aria-label="发送对话消息"]').click()`);
    await until(`document.querySelector('.mission-chat').textContent.includes('后台发现与体检任务已启动')`);
    await until(`JSON.parse(localStorage.getItem('honeyagent.mission.v1')).some(session=>session.remote?.runId==='fixture-chat-task')`);
    assert.equal(await run(`JSON.parse(localStorage.getItem('honeyagent.mission.v1')).filter(session=>session.remote?.runId==='fixture-chat-task').length`), 1);
    assert.equal(await run(`document.querySelector('.mission-chat').textContent.includes('直接分析这个任务')`), true);
    assert.equal(requests.filter(item => item.url.endsWith('/chat')).at(-1).body.question, '请扫描 192.168.50.0/24 并体检');
    Object.assign(chatTask, { revision: 2, status: 'completed', phase: 'finished', processed: 1, summary: '后台合成任务完成' });
    await until(`JSON.parse(localStorage.getItem('honeyagent.mission.v1')).find(session=>session.remote?.runId==='fixture-chat-task')?.remote.status==='completed'`);
    await run(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('新任务')).click()`);
    await until(`!!document.querySelector('.mission-setup')`);
    await run(`(() => {const select=document.querySelector('[aria-label="采集方式"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(select,'network');select.dispatchEvent(new Event('change',{bubbles:true}));})()`);
    await until(`!!document.querySelector('[aria-label="智能体检查需求"]')`);
    await until(`!!document.querySelector('[aria-label="选择采集点 实验室"]')`);
    await run(`document.querySelector('[aria-label="选择采集点 实验室"]').click()`);
    await until(`document.querySelector('.setup-network-targets button[aria-pressed=true] strong')?.textContent==='172.26.224.0/19'`);
    await run(`(() => {const input=document.querySelector('[aria-label="智能体检查需求"]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'识别 Web 与 SSH，检查证书');input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    await sleep(100);
    fs.writeFileSync('.local/center-multisite-setup.png', (await win.webContents.capturePage()).toPNG());
    await run(`document.querySelector('.mission-setup').requestSubmit()`);
    await until(`!!document.querySelector('.topology-workspace')`);
    const network = requests.filter(item=>item.url==='/v1/runs' && item.body).at(-1).body;
    assert.equal(network.mode, 'network'); assert.equal(network.scope,'172.26.224.0/19'); assert.equal(network.approved, true);
    assert.deepEqual(network.agentIds, ['a', 'b']);
    await until(`JSON.parse(localStorage.getItem('honeyagent.mission.v1')).some(session=>session.remote?.runId==='fixture-site-b')`);
    assert.equal(network.ports, undefined); assert.equal(network.udpPorts, undefined); assert.equal(network.reverseDns, undefined);
    assert.equal(network.useAgentNetwork, true); assert.equal(network.useAgentAddress, false);
    await until(`document.querySelector('.run-state').textContent==='AI 分析中'`); assert.match(network.note,/Web/);
    await until(`!!document.querySelector('.discovery-summary')`);
    await run(`document.querySelector('.discovery-summary summary').click()`);
    assert.equal(await run(`document.querySelectorAll('.discovery-summary tbody tr').length`), 1);
    assert.equal(await run(`document.querySelectorAll('.discovery-summary p').length`),0);
    assert.ok(await run(`document.querySelector('.discovery-summary').getBoundingClientRect().left-document.querySelector('.inspector-content').getBoundingClientRect().left>=12`));
    assert.match(await run(`document.querySelector('.discovery-review-counts').textContent`), /复核无响应 2.*复核受限 2.*缺少记录 2/);
    for (const label of ['缓存地址记录 · 已探测，未收到响应','缓存地址记录 · 探测受限','缓存地址记录 · 缺少探测记录']) {
        assert.equal(await run(`!!document.querySelector('[aria-label="展开分组 ${label}"]')`),true);
    }
    await run(`document.querySelector('[aria-label="展开分组 缓存地址记录 · 已探测，未收到响应"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`);
    await until(`!!document.querySelector('[data-node="network-host-30"]')`);
    await run(`document.querySelector('[data-node="network-host-30"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`);
    await until(`document.querySelector('.node-discovery-evidence')?.textContent.includes('已复核，本次未收到响应')`);
    await sleep(150);
    fs.writeFileSync(path.join(root,'resource-verification.png'),(await win.webContents.capturePage()).toPNG());
    await run(`document.querySelector('#tab-timeline').click()`);
    Object.assign(snapshot,{revision:2,status:'paused',phase:'analysis',error:'AI 总结待重试：模型响应超时。实际采集记录已保留。'});
    await until(`document.querySelector('.run-state').textContent==='AI 总结待重试'`);
    assert.ok(await run(`document.querySelector('.agent-run-progress').textContent.includes('模型响应超时')`));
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
    // Let the debounced save finish before replacing the saved record with the legacy fixture.
    await until(`JSON.parse(localStorage.getItem('honeyagent.mission.v1')).find(session=>session.remote?.runId==='fixture-run')?.remote.status==='partial'`);
    await run(`(() => { const sessions=JSON.parse(localStorage.getItem('honeyagent.mission.v1')); const primary=sessions.find(session=>session.remote?.runId==='fixture-run'); primary.remote.status='failed'; primary.remote.revision=2; localStorage.setItem('honeyagent.mission.v1', JSON.stringify([primary,...sessions.filter(session=>session!==primary)])); })()`);
    const getsBeforeReload = requests.filter(item => item.url === '/v1/runs/fixture-run').length;
    await win.reload();
    await until(`document.querySelector('.run-state')?.textContent==='部分完成'`);
    assert.ok(requests.filter(item => item.url === '/v1/runs/fixture-run').length > getsBeforeReload);
    await run(`Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('新任务')).click()`);
    await until(`document.querySelector('.setup-network-targets button[aria-pressed=true] strong')?.textContent==='172.26.224.0/19'`);
    reportedNetwork = { available: true, interfaces: [{ name: 'Hotspot', ip: '10.236.194.90', cidr: '10.236.194.0/24',
        prefix: 24, defaultRoute: true, addresses: 256, scanAllowed: true }] };
    await run(`document.querySelector('.setup-agent-connection button').click()`);
    await until(`document.querySelector('.setup-network-targets button[aria-pressed=true] strong')?.textContent==='10.236.194.0/24'`);
    assert.ok(await run(`!!document.querySelector('[aria-label="扫描网段 10.236.194.0/24"]')`));
    assert.equal(await run(`!!document.querySelector('[aria-label="确认检查范围"]')`), false);
    rejectStart = true;
    await run(`document.querySelector('.mission-setup').requestSubmit()`);
    await until(`document.querySelector('.mission-error')?.textContent.includes('10.236.194.0/24')`);
    assert.match(await run(`document.querySelector('.mission-error').textContent`), /当前网络/);
    console.log('PASS: private connection/model settings, discovery coverage, Markdown, reports, multi-site/chat tasks and recovery. All fixtures synthetic. Screenshot directory: ' + root);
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
