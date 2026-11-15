// Explicit live center + collector integration; never part of npm test.
const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
app.disableHardwareAcceleration();
app.setPath('userData', path.resolve('.local/agent-live-profile-' + Date.now()));
const liveAI = process.env.TRACEGRID_LIVE_AI === '1';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const timeout = setTimeout(() => { console.error('Center/collector integration timeout'); app.exit(1); }, 300000);

async function verify(win) {
    win.webContents.setBackgroundThrottling(false);
    const run = code => win.webContents.executeJavaScript(code);
    async function until(code, label) {
        for (let attempt = 0; attempt < 1200; attempt++) {
            if (await run(code)) return;
            await sleep(100);
        }
        throw Error(label);
    }
    await until(`!!document.querySelector('.mission-setup')`, 'setup');
    const status = await run('window.tracegridAgent.status()');
    assert.equal(status.schemaVersion, 1);
    assert.ok(status.agents?.some(agent => agent.online), 'a real collector must be online');
    await until(`document.querySelectorAll('.setup-collection-agents input:checked').length===1`, 'selected collector');
    const draftId = await run(`JSON.parse(localStorage.getItem('honeyagent.mission.v1')).find(session=>session.status==='draft').id`);
    const sessionCode = `JSON.parse(localStorage.getItem('honeyagent.mission.v1')).find(session=>session.id===${JSON.stringify(draftId)})`;
    assert.equal(await run(`!!document.querySelector('[aria-label="AI证据分析"]')`), false);
    await run(`(() => {const select=document.querySelector('[aria-label="采集方式"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(select,'local');select.dispatchEvent(new Event('change',{bubbles:true}));})()`);
    await sleep(100);
    await run(`document.querySelector('.mission-setup').requestSubmit()`);
    await until(`!!document.querySelector('.topology-workspace')`, 'real task started');
    await until(`['completed','partial'].includes((${sessionCode}).remote?.status)`, 'real task completed');
    const session = await run(sessionCode);
    assert.ok(session.remote);
    assert.equal(session.remote.agentId, status.agents.find(agent => agent.online).id);
    assert.ok(['completed', 'partial'].includes(session.remote.status), session.messages.at(-1)?.text);
    assert.ok(session.operations.some(operation => operation.change.node?.ip === '127.0.0.1'));
    assert.ok(session.operations.some(operation => operation.assessment));
    assert.ok(session.operations.every(operation => !operation.investigation && !operation.deployment && !operation.evidence.startsWith('SIM-')));
    assert.equal(await run(`document.querySelectorAll('[data-attack-event]').length`), 0);
    if (session.remote.status === 'completed') assert.ok(session.operations.some(operation => operation.title === 'AI 证据解读'));
    await run(`document.querySelector('#tab-report').click()`);
    await sleep(200);
    assert.match(await run(`document.querySelector('.analysis-panel').textContent`), /尚无执行结果|未执行/);
    fs.mkdirSync('.local', { recursive: true });
    fs.writeFileSync('.local/agent-live-report.png', (await win.webContents.capturePage()).toPNG());
    const id = session.remote.runId;
    // The center may restore earlier tasks; keep this selected task first on reload.
    await run(`(() => {const values=JSON.parse(localStorage.getItem('honeyagent.mission.v1'));values.sort((a,b)=>Number(b.id===${JSON.stringify(draftId)})-Number(a.id===${JSON.stringify(draftId)}));localStorage.setItem('honeyagent.mission.v1',JSON.stringify(values));})()`);
    await win.reload();
    await until(`!!document.querySelector('[data-node]')`, 'stored real task restored');
    assert.equal(await run(`(${sessionCode}).remote.runId`), id);
    assert.equal(await run(`document.querySelectorAll('[data-attack-event]').length`), 0);
    if (liveAI) {
        const answer = await run(`window.tracegridAgent.chat(${JSON.stringify(id)},'只根据本任务证据，用一句话说明本次检查的局限。')`);
        assert.ok(answer.text.length > 5, 'real provider chat returned no answer');
    }
    console.log(`PASS: REAL center-to-collector OS collection, authenticated desktop IPC, site-scoped graph and assessments, history/persistence/reload${liveAI ? ', REAL configured provider evidence chat' : ''}. No subnet scan or deployment performed.`);
}

app.on('browser-window-created', (_, win) => win.webContents.once('did-finish-load', async () => {
    try { await verify(win); clearTimeout(timeout); app.exit(0); }
    catch (error) { console.error(error); clearTimeout(timeout); app.exit(1); }
}));
require('../apps/desktop/main.cjs');
