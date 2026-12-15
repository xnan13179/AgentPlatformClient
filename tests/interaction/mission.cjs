const { app, BrowserWindow } = require('electron');
app.disableHardwareAcceleration();
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'), http = require('node:http');
app.setPath('userData', path.resolve('.local/mission-test-' + Date.now()));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const timeout = setTimeout(() => { console.error('Mission UI timeout'); app.exit(1); }, 180000);
async function verify(win) {
  // Keep physical mouse activity on the desktop out of trusted test pointer events.
  win.webContents.setBackgroundThrottling(false);
  win.setIgnoreMouseEvents(true);
  win.show();
  win.webContents.debugger.attach('1.3');
  const run = code => win.webContents.executeJavaScript(code).catch(error=>{console.error('Renderer evaluation failed:',code);throw error;});
  async function until(code, label) { for (let i = 0; i < 450; i++) { if (await run(code)) return; await sleep(100); } throw Error(label); }
  async function click(text) {
    await run(`(() => { const button = [...document.querySelectorAll('button')].find(b => b.getClientRects().length && b.textContent.trim() === ${JSON.stringify(text)}); if (!button) throw Error('Missing visible button: ' + ${JSON.stringify(text)}); button.click(); })()`);
    await sleep(100);
  }
  async function label(text) {
    await run(`(() => { const button = [...document.querySelectorAll('[aria-label]')].find(b => b.getClientRects().length && b.getAttribute('aria-label') === ${JSON.stringify(text)}); if (!button) throw Error('Missing label: ' + ${JSON.stringify(text)}); button.click(); })()`);
    await sleep(100);
  }
  async function pointerClick(x,y) {
    await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
    await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1});
    await sleep(100);
  }
  async function dismissChainOnBlank() {
    const point=await run(`(() => {const r=document.querySelector('.mission-graph').getBoundingClientRect();return {x:r.left+5,y:r.bottom-5};})()`);
    await pointerClick(point.x,point.y);
    assert.equal(await run(`!!document.querySelector('.chain-window')`),false,'outside blank pointer click dismisses the chain window');
  }
  async function tab(name) { await run(`document.querySelector('#tab-${name}').click()`); await sleep(100); }
  async function shot(name) {
    win.show();
    await sleep(350); fs.mkdirSync('.local', { recursive: true });
    for (let attempt = 0; attempt < 3; attempt++) {
      try { fs.writeFileSync('.local/mission-' + name + '.png', (await win.webContents.capturePage()).toPNG()); return; }
      catch (error) { if (attempt === 2) throw error; await sleep(500); }
    }
  }
  async function noOverflow() { assert.ok(await run(`document.documentElement.scrollWidth === innerWidth`), 'no horizontal page overflow'); }
  async function nodeCoordinates() {
    assert.ok(await run(`(() => {
      const svg=document.querySelector('.mission-graph > svg');
      return [...svg.querySelectorAll('[data-node]')].every(node => {
        const base=node.transform.baseVal.consolidate().matrix;
        const declared=new DOMPoint(base.e,base.f).matrixTransform(svg.getCTM());
        const actual=new DOMPoint(0,0).matrixTransform(node.getCTM());
        return Math.abs(declared.x-actual.x)<1 && Math.abs(declared.y-actual.y)<1;
      });
    })()`), 'node entry animation preserves declared SVG positions');
  }
  async function dragCanvas(modifiers=0) {
    const point=await run(`(() => {
      const svg=document.querySelector('.mission-graph > svg'),r=svg.getBoundingClientRect();
      for(let y=r.bottom-100;y>r.top+120;y-=25)for(let x=r.left+25;x<r.right-160;x+=25){
        const target=document.elementFromPoint(x,y);
        if(target?.parentElement===svg&&target.tagName.toLowerCase()==='rect')return {x,y};
      }
      throw Error('No blank canvas drag point');
    })()`);
    const before=await run(`(() => {const svg=document.querySelector('.mission-graph > svg'),node=svg.querySelector('[data-node]');return {view:svg.getAttribute('viewBox'),transform:node.getAttribute('transform'),node:node.getAttribute('data-node'),bounds:node.getBoundingClientRect().toJSON()};})()`);
    await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mouseMoved',...point,modifiers});
    await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',buttons:1,clickCount:1,modifiers});
    for(let step=1;step<=5;step++) {
      await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mouseMoved',x:point.x+step*12,y:point.y+step*6,button:'left',buttons:1,modifiers});
      await sleep(30);
    }
    await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mouseReleased',x:point.x+60,y:point.y+30,button:'left',buttons:0,clickCount:1,modifiers});
    await sleep(100);
    const after=await run(`(() => {const svg=document.querySelector('.mission-graph > svg'),node=svg.querySelector('[data-node="${before.node}"]');return {view:svg.getAttribute('viewBox'),transform:node.getAttribute('transform'),bounds:node.getBoundingClientRect().toJSON()};})()`);
    if(modifiers===1)assert.notEqual(after.transform,before.transform,'Alt drag rotates 3D');
    else {
      assert.notEqual(after.view,before.view,'blank drag changes viewport');
      assert.equal(after.transform,before.transform,'plain drag preserves graph layout and orientation');
      assert.ok(Math.abs(after.bounds.x-before.bounds.x-60)<3&&Math.abs(after.bounds.y-before.bounds.y-30)<3,'content follows drag in both directions at current zoom');
    }
    assert.equal(await run(`document.querySelector('.mission-graph').classList.contains('is-panning')`),false);
  }
  async function dragSidebar(side, delta) {
    await sleep(300);
    const point = await run(`(() => { const r = document.querySelector('.${side}-resizer').getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
    await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point });
    await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', buttons: 1, clickCount: 1 });
    await sleep(50);
    for (let step = 1; step <= 8; step++) {
      await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x + Math.round(delta * step / 8), y: point.y, button: 'left', buttons: 1 });
      await sleep(25);
    }
    await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x + delta, y: point.y, button: 'left', buttons: 0, clickCount: 1 });
    await sleep(100);
  }
  async function logSize() {
    return run(`(() => {
      const separator=document.querySelector('[aria-label="调整日志高度"]');
      return {
        rendered:document.querySelector('.mission-logs').getBoundingClientRect().height,
        current:Number(separator.getAttribute('aria-valuenow')),
        min:Number(separator.getAttribute('aria-valuemin')),
        max:Number(separator.getAttribute('aria-valuemax'))
      };
    })()`);
  }
  async function logKey(key) {
    const before=await logSize();
    const expected=Math.max(before.min,Math.min(before.max,before.current+(key==='ArrowUp'?24:-24)));
    await run(`document.querySelector('[aria-label="调整日志高度"]').dispatchEvent(new KeyboardEvent('keydown',{key:${JSON.stringify(key)},bubbles:true}))`);
    await until(`Number(document.querySelector('[aria-label="调整日志高度"]').getAttribute('aria-valuenow'))===${expected}`,'log keyboard resize');
    assert.equal((await logSize()).rendered,expected,'log keyboard resize respects the actual viewport limit');
  }
  async function logResponsiveResize() {
    const width=await run('innerWidth');
    async function viewport(height) {
      await win.webContents.debugger.sendCommand('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
      // Windows display scaling may round a requested CSS viewport by one pixel.
      // Assert both sides of the compact breakpoint against the actual viewport.
      await until(`Math.abs(innerHeight-${height})<=1 && (innerHeight<=760)===${height<=760} && Number(document.querySelector('[aria-label="调整日志高度"]').getAttribute('aria-valuemax'))===Math.floor(Math.min(280,parseFloat(getComputedStyle(document.querySelector('.mission-logs')).maxHeight)))`,'responsive log height limit');
      const size=await logSize();
      assert.equal(size.rendered,size.current,'reported log height matches the rendered size after a viewport resize');
      assert.ok(size.current>=size.min&&size.current<=size.max);
    }
    async function dragLog(delta) {
      const before=await logSize();
      const point=await run(`(() => {const r=document.querySelector('.log-resizer').getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};})()`);
      await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mouseMoved',...point});
      await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',buttons:1,clickCount:1});
      for(let step=1;step<=4;step++) {
        await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mouseMoved',x:point.x,y:point.y-delta*step/4,button:'left',buttons:1});
        await sleep(25);
      }
      await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mouseReleased',x:point.x,y:point.y-delta,button:'left',buttons:0,clickCount:1});
      await sleep(100);
      const expected=Math.max(before.min,Math.min(before.max,before.current+delta));
      assert.equal((await logSize()).rendered,expected,'log dragging starts at its visible height and respects viewport limits');
      assert.equal((await logSize()).current,expected);
    }
    try {
      await viewport(1000);
      for(let step=0;step<8;step++)await logKey('ArrowDown');
      assert.equal((await logSize()).rendered,120);
      await logKey('ArrowUp');await logKey('ArrowUp');
      assert.equal((await logSize()).rendered,168,'tall viewport allows a 168px log dock');
      await viewport(650);
      assert.equal((await logSize()).rendered,130,'short viewport preserves the compact dock');
      await dragLog(-6);await dragLog(40);
      await logKey('ArrowDown');await logKey('ArrowUp');await logKey('ArrowUp');
      await viewport(760);assert.equal((await logSize()).max,130);
      await viewport(761);await logKey('ArrowUp');
      assert.equal((await logSize()).rendered,154,'growing the viewport restores resizing above the compact limit');
    } finally {
      await win.webContents.debugger.sendCommand('Emulation.clearDeviceMetricsOverride');
    }
  }
  await until(`!!document.querySelector('.mission-setup')`, 'real setup');
  assert.equal(await run(`!!document.querySelector('[aria-label="本地演示"]') || !!document.querySelector('.setup-source')`),false,'no production demo entry');
  await run(`localStorage.setItem('honeyagent.v3.legacy-proof','keep')`);
  await shot('setup');
  await label('设置'); await shot('settings'); await label('关闭设置');
  const {createOperations: testOperations,missionSummary: testSummary}=await import('../fixtures/mission/index.mjs');
  const fixtureOps=testOperations('192.0.2.0/28').map(op=>({...op,completedAt:'2026-10-13T00:00:00Z'}));
  const fixtureSession={id:'visual-test',title:'交互测试记录',scope:'192.0.2.0/28',note:'synthetic fixture',status:'completed',completed:fixtureOps.length,operations:fixtureOps,
    remote:{runId:'visual-test',revision:1,status:'completed',processed:8,total:8,analyze:false},
    messages:[{id:'start',role:'assistant',text:'测试记录已载入'},
      {id:'q1',role:'user',text:'解释选中节点'}, {id:'a1',role:'assistant',text:'边界网关 · 192.0.2.1'},
      {id:'q2',role:'user',text:'解释历史操作'}, {id:'a2',role:'assistant',text:'op-001 记录'},
      {id:'result',role:'assistant',kind:'result',text:testSummary(fixtureOps,fixtureOps.length)}]};
  const oldDemo={...fixtureSession,id:'old-demo'}; delete oldDemo.remote;
  await run('localStorage.setItem("honeyagent.mission.v1",'+JSON.stringify(JSON.stringify([fixtureSession,oldDemo]))+')');
  await win.reload(); await until(`!!document.querySelector('.topology-workspace')`,'fixture projection');
  assert.equal(await run(`JSON.parse(localStorage.getItem('honeyagent.mission.v1')).length`),1,'old demo removed from visible task list');
  assert.equal(await run(`JSON.parse(localStorage.getItem('tracegrid.mission.synthetic-archive.v1'))[0].id`),'old-demo','removed demo record remains recoverable');
  assert.ok(await run(`!!document.querySelector('.mission-graph.view-3d')`));
  assert.ok(await run(`!!document.querySelector('.mission-composer') && !!document.querySelector('.mission-logs')`));
  assert.ok(await run(`(() => {const buttons=[...document.querySelectorAll('.inspector-tabs button')];return buttons.length===6&&buttons.every(b=>Math.abs(b.getBoundingClientRect().top-buttons[0].getBoundingClientRect().top)<1);})()`));
  assert.equal(await run(`!!document.querySelector('.stage-gate')`),false);
  const originalCanvasWidth = await run(`document.querySelector('.mission-graph').getBoundingClientRect().width`);
  await dragSidebar('left',60); await dragSidebar('left',-220);
  assert.ok(await run(`!!document.querySelector('.rail-hidden')`));
  await dragSidebar('left',180); await dragSidebar('right',-60); await dragSidebar('right',240);
  assert.equal(await run(`!!document.querySelector('.mission-inspector')`),false);
  assert.ok(await run(`document.querySelector('.mission-graph').getBoundingClientRect().width > ${originalCanvasWidth+250}`));
  await dragSidebar('right',-332);
  await tab('chat'); assert.ok(await run(`!!document.querySelector('.mission-chat.right') && !document.querySelector('.mission-composer')`));
  await label('展开对话'); assert.ok(await run(`!!document.querySelector('.mission-chat.expanded')`));
  assert.ok(await run(`getComputedStyle(document.querySelector('.chat-message.user .chat-avatar')).display!=='none'`));
  await label('还原对话'); await tab('timeline');
  await logKey('ArrowUp'); await logResponsiveResize();
  const beforeEvidenceNodes = await run(`document.querySelectorAll('[data-node]').length`);
  await run(`document.querySelector('.timeline-operation').click()`); await sleep(100);
  assert.ok(await run(`!!document.querySelector('.operation-evidence')`));
  assert.equal(await run(`document.querySelectorAll('[data-node]').length`),beforeEvidenceNodes);
  await click('查看此刻拓扑');
  assert.equal(await run(`document.querySelectorAll('[data-node]').length`),0);
  await click('返回最新');
  await click('新任务'); await until(`!!document.querySelector('.mission-setup')`,'new real task');
  await run(`document.querySelectorAll('.session-item')[1].click()`); await sleep(100);
  assert.ok(await run(`!!document.querySelector('.mission-graph.view-3d')`));
  await click('2D'); await nodeCoordinates(); await shot('2d');
  assert.equal(await run(`document.querySelectorAll('[data-attack-event]').length`), 6);
  await run(`document.querySelector('[data-node="web"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await sleep(100);
  assert.equal(await run(`document.querySelectorAll('.mission-node.chain-highlight').length`), 5);
  assert.equal(await run(`document.querySelectorAll('[data-attack-event].chain-selected').length`), 6);
  await label('查看完整攻击链');
  assert.ok(await run(`!!document.querySelector('.chain-window')`));
  assert.match(await run(`document.querySelector('.chain-window').textContent`), /203\.0\.113\.42/);
  assert.equal(await run(`document.querySelectorAll('.chain-window .event-sequence li').length`),6);
  assert.equal(await run(`document.querySelectorAll('.chain-window .chain-overview button').length`),6);
  await run(`document.querySelector('.chain-window .investigation-tabs button:nth-child(2)').click()`);await sleep(100);
  assert.equal(await run(`document.querySelectorAll('.chain-window .behavior-sequence > li').length`),4);
  await run(`document.querySelector('.chain-window .behavior-sequence button').click()`);await sleep(100);
  await label('回放攻击顺序');await sleep(1700);
  assert.ok(await run(`document.querySelectorAll('[data-attack-event].event-current').length===1`));
  await label('暂停链路回放');await shot('chain-window');
  await dismissChainOnBlank();
  await click('3D'); await nodeCoordinates(); await shot('attack-chain');
  await tab('honey');assert.ok(await run(`!!document.querySelector('.honey-compact')`));
  await label('展开蜜点详情');assert.match(await run(`document.querySelector('.honey-expanded').textContent`),/budget-review/);await shot('honey-detail');await label('关闭蜜点详情');
  await tab('trace');assert.ok(await run(`!!document.querySelector('.investigation-compact')`));
  await label('展开溯源详情');assert.ok(await run(`!!document.querySelector('.investigation-expanded')`));
  assert.ok(await run(`parseFloat(getComputedStyle(document.querySelector('.investigation-expanded .event-sequence strong')).fontSize)>=16`),'detail event titles have a readable size');
  assert.ok(await run(`parseFloat(getComputedStyle(document.querySelector('.investigation-expanded .event-sequence p')).fontSize)>=14`),'detail descriptions have a readable size');
  await shot('trace-events');
  await run(`document.querySelector('.investigation-expanded .investigation-tabs button:nth-child(3)').click()`);await sleep(100);
  assert.match(await run(`document.querySelector('.tool-catalog').textContent`), /PowerShell/);await shot('tools');
  await label('关闭溯源详情');await click('蜜点');assert.ok(await run(`!!document.querySelector('.honey-expanded')`));await label('关闭蜜点详情');
  await click('溯源');assert.ok(await run(`!!document.querySelector('.investigation-expanded')`));await label('关闭溯源详情');
  await label('打开对话'); assert.match(await run(`document.querySelector('.chat-messages').textContent`), /任务结果摘要/);
  assert.equal(await run(`document.querySelectorAll('.result-message').length`), 1);
  assert.equal(await run(`document.querySelectorAll('.chat-message').length`), 6, 'one kickoff, two user/reply pairs, one final result');
  await shot('chat-result');
  assert.match(await run(`document.querySelector('.result-message').textContent`), /观测关系/);
  await label('展开对话'); await click('查看分析报告'); assert.ok(await run(`!!document.querySelector('.analysis-expanded')`));
  await click('体检分析'); assert.ok(await run(`document.querySelectorAll('.finding-card').length > 0`)); await shot('assessment');
  await click('溯源与归因');await run(`document.querySelector('.analysis-expanded .investigation-tabs button:nth-child(4)').click()`);await sleep(100); assert.match(await run(`document.querySelector('.analysis-expanded').textContent`), /具体家族未归类/); await shot('attribution');
  await label('还原分析'); await tab('timeline');
  await run(`document.querySelector('[data-node="web"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await sleep(100);
  await run(`document.querySelector('.evidence-button').click()`); await sleep(100);
  assert.equal(await run(`document.querySelectorAll('[data-node]').length`), 3); await click('返回最新');
  await label('扩大拓扑'); assert.ok(await run(`document.querySelector('.mission-graph').getBoundingClientRect().height > innerHeight * .8`));
  for(const dimension of ['2D','3D']) {
    await click(dimension);await label('放大');await label('放大');await dragCanvas();
    if(dimension==='3D')await dragCanvas(1);
    await click('适应');
  }
  await shot('compact-toolbar-fullscreen');
  await label('还原拓扑');
  await click('新任务'); await run(`document.querySelector('.delete-session').click()`); await sleep(100); await click('取消');
  assert.equal(await run(`document.querySelectorAll('.session-item').length`), 3);
  await run(`document.querySelector('.delete-session').click()`); await sleep(100); await click('确认删除');
  assert.equal(await run(`document.querySelectorAll('.session-item').length`), 2);
  await run(`document.querySelectorAll('.session-item')[1].click()`); await sleep(100);
  await tab('report'); await click('体检分析'); assert.ok(await run(`!!document.querySelector('.finding-card.high')`)); await shot('analysis-sidebar');
  win.setContentSize(1000, 760); await sleep(350); await noOverflow();
  assert.equal(await run(`document.querySelectorAll('.mission-graph').length`), 1, 'only one topology after task switches and viewport resize');
  assert.ok(await run(`document.querySelector('.mission-control').scrollWidth <= document.querySelector('.mission-control').clientWidth`));
  await shot('compact');
  win.setContentSize(760, 640); await sleep(350); await noOverflow();
  await label('隐藏右侧栏'); await label('打开对话'); await noOverflow();
  assert.ok(await run(`document.querySelector('.chat-input').getBoundingClientRect().bottom <= innerHeight`));
  await run(`(() => {
    const nodes=Array.from({length:500},(_,i)=>({id:'large-'+i,name:'批量终端'+i,ip:'10.0.'+Math.floor(i/250)+'.'+(i%250),type:'终端',risk:false,honey:false,services:[],source:'合成测试样例',x:0,y:0}));
    const operations=nodes.map((node,index)=>({id:'op-'+index,index,stage:'topology',title:'发现资产',output:'合成测试样例',source:'合成测试样例',evidence:'FIX-'+index,change:{node}}));
    localStorage.setItem('honeyagent.mission.v1',JSON.stringify([{id:'large-fixture',remote:{runId:'large-test',revision:1,status:'completed',processed:1,total:1,analyze:false},title:'大图测试',scope:'10.0.0.0/16',status:'completed',completed:operations.length,operations,messages:[]}]));
  })()`);
  await win.reload();await until(`!!document.querySelector('.graph-explorer,.page-strip')`,'large graph');
  assert.ok(await run(`document.querySelectorAll('[data-node]').length<=64`));
  await label('分组总览');
  await run(`document.querySelector('[aria-label^="展开分组"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`);await sleep(100);
  await run(`document.querySelector('[aria-label="展开分组 其他主机"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`);await sleep(100);
  assert.equal(await run(`document.querySelectorAll('[data-node]').length`),8);
  await nodeCoordinates();
  const firstPage=await run(`document.querySelector('[data-node]').getAttribute('data-node')`);
  await label('下一页资产');assert.notEqual(await run(`document.querySelector('[data-node]').getAttribute('data-node')`),firstPage);
  await click('2D');await shot('large-2d');await click('3D');await shot('large-3d');
  await run(`(() => {const el=document.querySelector('[aria-label="搜索拓扑资产"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'批量终端499');el.dispatchEvent(new Event('input',{bubbles:true}));})()`);await sleep(100);
  assert.equal(await run(`document.querySelectorAll('[data-node]').length`),1);assert.equal(await run(`document.querySelector('[data-node]').getAttribute('data-node')`),'large-499');
  const {createOperations}=await import('../fixtures/mission/index.mjs');
  const singleOps=createOperations('192.0.1.10');
  const single={id:'single-fixture',remote:{runId:'single-test',revision:1,status:'completed',processed:1,total:1,analyze:false},title:'单节点链路',scope:'192.0.1.10',status:'completed',completed:singleOps.length,operations:singleOps,messages:[]};
  await run('localStorage.setItem("honeyagent.mission.v1",'+JSON.stringify(JSON.stringify([single]))+')');
  win.setContentSize(1600,1000);await win.reload();await until(`document.querySelectorAll('[data-attack-event]').length===6`,'single host chain');
  await label('隐藏右侧栏');
  for(const dimension of ['2D','3D']) {
    await click(dimension);
    assert.equal(await run(`document.querySelectorAll('.local-event-row').length`),4);
    assert.equal(await run(`document.querySelectorAll('.local-event-panel').length`),1);
    assert.ok(await run(`(() => {const rows=[...document.querySelectorAll('.local-event-row rect')].map(e=>e.getBoundingClientRect());return rows.every((a,i)=>rows.every((b,j)=>i===j||a.bottom<=b.top||b.bottom<=a.top||a.right<=b.left||b.right<=a.left));})()`),'local event rows never overlap');
    await shot('single-'+dimension.toLowerCase());
  }
  const localPoint=await run(`(() => {const r=document.querySelector('.local-event-row rect').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
  await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mousePressed',...localPoint,button:'left',buttons:1,clickCount:1});
  await win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mouseReleased',...localPoint,button:'left',buttons:0,clickCount:1});await sleep(100);
  assert.ok(await run(`!!document.querySelector('.chain-window')`),'local event rows retain chain detail interaction');
  await dismissChainOnBlank();
  const multiOps=createOperations('192.0.2.0/24');
  const multi={id:'multi-fixture',remote:{runId:'multi-test',revision:1,status:'completed',processed:1,total:1,analyze:false},title:'多链路分析',scope:'192.0.2.0/24',status:'completed',completed:multiOps.length,operations:multiOps,messages:[]};
  await run('localStorage.setItem("honeyagent.mission.v1",'+JSON.stringify(JSON.stringify([multi]))+')');
  await win.reload();await until(`!!document.querySelector('.graph-investigation-picker select')`,'multiple investigations');
  assert.equal(await run(`document.querySelectorAll('.graph-investigation-picker option').length`),4);
  assert.equal(await run(`document.querySelector('.graph-investigation-picker select').value`),'');
  assert.equal(await run(`document.querySelectorAll('[data-attack-event]').length`),26);
  assert.equal(await run(`document.querySelectorAll('[data-external="true"][data-type="外部来源"]').length`),3,'all three origins appear together');
  assert.equal(await run(`document.querySelectorAll('[data-node="auth"]').length`),1,'shared identity service is not duplicated');
  assert.equal(await run(`document.querySelector('[data-node="auth"]').getAttribute('data-chain-count')`),'2');
  assert.equal(await run(`new Set([...document.querySelectorAll('[data-attack-event]')].map(element=>element.style.getPropertyValue('--attack-color'))).size`),3);
  for(const dimension of ['2D','3D']) {await click(dimension);await shot('multi-origins-'+dimension.toLowerCase());}
  assert.equal(await run(`!!document.querySelector('.attack-source-legend')`),false,'source list is collapsed by default');
  await label('展开攻击来源列表');
  await label('查看来源 203.0.113.124');
  assert.equal(await run(`document.querySelectorAll('[data-attack-event]').length`),9);
  assert.ok(await run(`!!document.querySelector('[data-node="supply-origin"]')`));
  const supplyPoint=await run(`(() => {const box=document.querySelector('[data-node="supply-origin"]').getBoundingClientRect();return {x:box.left+box.width/2,y:box.top+box.height/2};})()`);
  await pointerClick(supplyPoint.x,supplyPoint.y);
  assert.match(await run(`document.querySelector('.chain-window').textContent`),/203\.0\.113\.124/);
  await dismissChainOnBlank();
  await run(`(() => {const select=document.querySelector('.graph-investigation-picker select');select.value='CHAIN-lateral';select.dispatchEvent(new Event('change',{bubbles:true}));})()`);await sleep(150);
  assert.equal(await run(`document.querySelectorAll('[data-attack-event]').length`),11);
  assert.ok(await run(`!!document.querySelector('[data-node="lateral-origin"]') && !document.querySelector('[data-node="attack-origin"]')`),'each chain projects its own external source');
  for(const dimension of ['2D','3D']) {await click(dimension);await shot('multi-'+dimension.toLowerCase());}
  await label('聚焦当前攻击链');assert.equal(await run(`document.querySelectorAll('[data-node]').length`),9);
  for(const dimension of ['2D','3D']) {await click(dimension);await shot('multi-focus-'+dimension.toLowerCase());}

  await label('查看完整攻击链');
  assert.match(await run(`document.querySelector('.chain-window').textContent`),/203\.0\.113\.87/);
  assert.equal(await run(`document.querySelectorAll('.chain-window .event-sequence li').length`),11);
  await run(`document.querySelector('.chain-window .investigation-tabs button:nth-child(2)').click()`);await sleep(100);
  assert.ok(await run(`!!document.querySelector('.chain-window')`),'inside actions keep the popup open');
  await label('展开溯源详情');
  assert.equal(await run(`document.querySelector('.investigation-expanded .investigation-picker select').value`),'CHAIN-lateral','maximize retains the selected investigation');
  await shot('multi-detail');await label('关闭溯源详情');
  await tab('trace');
  await run(`(() => {const select=document.querySelector('.investigation-compact .investigation-picker select');select.value='CHAIN-lateral';select.dispatchEvent(new Event('change',{bubbles:true}));})()`);await sleep(100);
  await label('展开溯源详情');assert.equal(await run(`document.querySelector('.investigation-expanded .investigation-picker select').value`),'CHAIN-lateral');await label('关闭溯源详情');
  await tab('honey');await label('展开蜜点详情');
  assert.ok(await run(`parseFloat(getComputedStyle(document.querySelector('.honey-expanded .honey-fields dd')).fontSize)>=15`));
  assert.ok(await run(`parseFloat(getComputedStyle(document.querySelector('.honey-expanded .honey-parameters strong')).fontSize)>=18`));
  await run(`[...document.querySelectorAll('.honey-expanded .honey-records button')].find(b=>b.textContent.includes('文件服务')).click()`);await sleep(100);
  assert.match(await run(`document.querySelector('.honey-expanded').textContent`),/service-access\.txt/);
  assert.match(await run(`document.querySelector('.honey-expanded .honey-section:last-of-type').textContent`),/SIM-LAT-06/);
  await shot('honey-shared-detail');await label('关闭蜜点详情');
  console.log('PASS: zoomed fullscreen pan in 2D/3D and Alt rotation; compact search/source tools;  real-only setup, synthetic-history archival, evidence recovery and responsive panels; three simultaneous attack origins and 26 events with shared assets, source filtering, per-chain details and outside dismissal; honey records, 2D/3D focus and 500-node pagination; chat, logs, analysis and attribution.');
}
if (process.env.MISSION_SURFACE === 'desktop') {
  app.on('browser-window-created', (_, win) => win.webContents.once('did-finish-load', async () => {
    try { await verify(win); clearTimeout(timeout); app.exit(0); }
    catch (error) { console.error(error); clearTimeout(timeout); app.exit(1); }
  }));
  const fixtureToken='isolated-interaction-status-token';
  const statusServer=http.createServer((req,res)=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify({schemaVersion:1,name:'Interaction fixture',version:'test',modelConfigured:false,capabilities:[],network:{available:true,maxAddresses:16384,interfaces:[]}}));});
  statusServer.listen(0,'127.0.0.1',()=>{
    const profile=path.resolve('.local/interaction-status-'+Date.now()+'.json');
    fs.writeFileSync(profile,JSON.stringify({schemaVersion:1,url:'http://127.0.0.1:'+statusServer.address().port,token:fixtureToken}));
    process.env.TRACEGRID_AGENT_PROFILE=profile;
    require('../../apps/desktop/main.cjs');
  });
} else app.whenReady().then(async () => {
  let server;
  try {
    const root = path.resolve(process.env.HONEYAGENT_WEB_DIST || 'dist-web');
    server = http.createServer((req, res) => {
      const pathname = new URL(req.url, 'http://localhost').pathname.replace(/^\/preview\//, '/');
      const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
      if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      fs.readFile(file, (error, data) => { if (error) { res.writeHead(404).end(); return; } res.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html'); res.end(data); });
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const win = new BrowserWindow({ show: false, width: 1600, height: 1000, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false } });
    await win.loadURL('http://127.0.0.1:' + server.address().port + '/preview/');
    await verify(win); clearTimeout(timeout); server.close(); app.exit(0);
  } catch (error) { console.error(error); clearTimeout(timeout); server?.close(); app.exit(1); }
});
