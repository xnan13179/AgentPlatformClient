// Chromium without preload/Node integration, HTTP root and subdirectory hosting.
const {app,BrowserWindow}=require('electron');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.env.HONEYAGENT_WEB_DIST||'dist-web');
app.setPath('userData',path.resolve('.local/web-smoke-'+Date.now()));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const timer=setTimeout(()=>{console.error('Browser smoke timeout');app.exit(1)},60000);
app.whenReady().then(async()=>{
 const external=[],errors=[];
 const server=http.createServer((req,res)=>{
  let relative=new URL(req.url,'http://localhost').pathname.replace(/^\/preview\//,'/');
  if(relative==='/')relative='/index.html';
  const file=path.resolve(root,'.'+relative);
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(e,data)=>{if(e){res.writeHead(404).end();return;}res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':'text/plain');res.end(data)});
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const win=new BrowserWindow({show:false,width:1600,height:1000,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true}});
 win.webContents.session.webRequest.onBeforeRequest((details,done)=>{if(!details.url.startsWith(base))external.push(details.url);done({})});
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message)});
 const run=code=>win.webContents.executeJavaScript(code);
 const click=async text=>{await run(`{const b=[...document.querySelectorAll('button')].find(b=>b.getClientRects().length&&(b.querySelector("strong")?.textContent.trim()||b.textContent.trim())===${JSON.stringify(text)});if(!b)throw Error('Missing '+${JSON.stringify(text)});b.click()}`);await sleep(150)};
 try{
 for(const route of ['/','/preview/']){
   await win.loadURL(base+route);await sleep(500);
   for(let attempt=0;attempt<20 && !await run(`!!document.querySelector('.module-switcher button')`);attempt++)await sleep(100);
   assert.equal(await run(`typeof window.honeyagent`),'undefined');
   assert.deepEqual(await run(`[...document.querySelectorAll('.module-switcher button span')].map(e=>e.textContent)`),['网络拓扑','归因分析','蜜点部署'],'product always includes all three pages');
   assert.equal(await run(`document.querySelector('.module-header > nav.module-switcher')!==null`),true,'module navigation is horizontal and outside the sidebar');
   assert.equal(await run(`getComputedStyle(document.querySelector('.module-switcher')).flexDirection`),'row');
   assert.ok(await run(`(()=>{const tabs=[...document.querySelectorAll('.module-tab')];return tabs.every((tab,index)=>index===0||tab.getBoundingClientRect().left>tabs[index-1].getBoundingClientRect().left)})()`),'module tabs are arranged left to right');
   assert.ok(await run(`document.querySelector('.sidebar').getBoundingClientRect().top>=document.querySelector('.module-header').getBoundingClientRect().bottom`),'sidebar starts below module navigation');
   assert.match(await run(`document.querySelector('.module-sidebar-heading').textContent`),/网络拓扑/,'topology owns its sidebar');
   assert.equal(await run(`typeof require`),'undefined');
   assert.ok(await run(`!!document.querySelector('.space-canvas')`));
   assert.equal(await run(`document.body.textContent.includes('服务端任务')`),false);
  }
  await run(`[...document.querySelectorAll('.module-switcher button')].find(b=>b.textContent.includes('蜜点部署')).click()`);await sleep(150);
  assert.match(await run(`document.querySelector('.module-sidebar-heading').textContent`),/蜜点部署/);
  assert.ok(await run(`!!document.querySelector('.sidebar .warehouse-nav')`),'warehouse belongs to deployment sidebar');
  assert.ok(await run(`!!document.querySelector('.deployment-create')`),'deployment starts with a task creation page');
  assert.match(await run(`document.querySelector('.deployment-source-preview').textContent`),/演示快照/,'source preview distinguishes demo data');
  await click('创建蜜点部署任务');await sleep(150);
  assert.ok(await run(`!!document.querySelector('.deployment-overview')`),'deployment task has its own overview');
  await click('蜜点仓库');await sleep(150);
  await run(`{const fields=[...document.querySelectorAll('.warehouse-card:first-child input')],setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;['测试文件蜜点','bait.docx','bait-tracked.docx'].forEach((value,index)=>{setter.call(fields[index],value);fields[index].dispatchEvent(new Event('input',{bubbles:true}))})}`);
  await click('保存配置');await sleep(150);
  assert.match(await run(`document.querySelector('.warehouse-list').textContent`),/测试文件蜜点/);
  await run(`[...document.querySelectorAll('.module-switcher button')].find(b=>b.textContent.includes('蜜点部署')).click()`);await sleep(150);
  // Deliberately reuse feature CSS classes outside their owner: no style may leak.
  for(const [index,feature,probe,property,expected] of [[0,'topology','attack-card','fill','rgb(0, 0, 0)'],[2,'deployment','attack-card','fill','rgb(0, 0, 0)'],[1,'analysis','template-card','paddingTop','0px']]){
   await run(`document.querySelectorAll('.module-switcher button')[${index}].click()`);await sleep(150);
   assert.equal(await run(`document.querySelector('.app-shell').dataset.feature`),feature);
   const padding=await run(`{const e=document.createElement('div');e.className=${JSON.stringify(probe)};document.querySelector('.main-panel').append(e);const padding=getComputedStyle(e)[${JSON.stringify(property)}];e.remove();padding}`);
   assert.equal(padding,expected,'foreign module class must not style this page');
  }
  // A generic button rule inside deployment's scope must not affect topology/analysis.
  const styleKey=await win.webContents.insertCSS('[data-feature="deployment"] .page-heading { outline: 7px solid rgb(1, 2, 3); }');
  for(const [index,width] of [[2,'7px'],[0,'0px'],[1,'0px']]){
   await run(`document.querySelectorAll('.module-switcher button')[${index}].click()`);await sleep(100);
   const actual=await run(`({style:getComputedStyle(document.querySelector('.page-heading')).outlineStyle,color:getComputedStyle(document.querySelector('.page-heading')).outlineColor})`);
   if(width==='0px')assert.equal(actual.style,'none','other pages must have no visible outline');
   else {assert.equal(actual.style,'solid');assert.equal(actual.color,'rgb(1, 2, 3)');}
  }
  await win.webContents.removeInsertedCSS(styleKey);
  await run(`document.querySelectorAll('.module-switcher button')[2].click()`);await sleep(100);
  await run(`document.querySelector('.workspace-switcher button:nth-child(2)').click()`);await sleep(100);
  await click('2D');
  await run(`document.querySelector('[data-node="web"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`);await sleep(150);
  assert.ok(await run(`!!document.querySelector('.preview-banner')`));await click('确认模拟部署');
  for(let attempt=0;attempt<30 && !await run(`document.querySelector('.instances')?.textContent.includes('模拟运行中')`);attempt++)await sleep(100);
  assert.match(await run(`document.querySelector('.instances').textContent`),/模拟运行中/);
  await run(`document.querySelector('.module-switcher button').click()`);await sleep(100);
  const currentGraph=await run(`document.querySelector('.graph-panel .subtle-label').textContent`);
  const changedAssets={version:1,label:'更换网络',assets:[{id:'web',name:'另一台主机',ip:'192.0.2.99',subnet:'192.0.2.0/24',type:'server',managed:true},{id:'unclassified',name:'待识别测试设备',ip:'192.0.2.100'}]};
  await click('新建拓扑任务');
  assert.equal(await run(`document.querySelectorAll('.task-setup-options button:disabled').length`),3,'reference browser must not expose online collection');await click('导入已有数据');
  assert.equal(await run(`!!document.querySelector('.server-connection')`),false,'file import needs no connection');
  await run(`{const input=document.querySelector('[aria-label="拓扑任务数据文件"]'),transfer=new DataTransfer();transfer.items.add(new File(['{invalid'],'broken.json',{type:'application/json'}));input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));}`);await sleep(100);
  assert.ok(await run(`!!document.querySelector('.task-setup [role="alert"]')`),'invalid file shows error');
  assert.equal(await run(`!!document.querySelector('.task-setup-preview')`),false,'invalid file cannot be confirmed');
  await run(`{const input=document.querySelector('[aria-label="拓扑任务数据文件"]'),transfer=new DataTransfer();transfer.items.add(new File([${JSON.stringify(JSON.stringify(changedAssets))}],'changed.json',{type:'application/json'}));input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));}`);await sleep(200);
  assert.match(await run(`document.querySelector('.task-setup-preview').textContent`),/2 台资产/);
  assert.equal(await run(`document.querySelector('.graph-panel .subtle-label').textContent`),currentGraph,'preview must not replace current graph');
  await click('确认导入并查看拓扑');await sleep(200);
  await run(`document.querySelector('.topology-inventory').open=true`);
  assert.match(await run(`document.querySelector('.topology-inventory').textContent`),/1 台类型待识别/);
  assert.match(await run(`document.querySelector('.topology-inventory').textContent`),/未记录开放端口/);
  await run(`{const input=document.querySelector('[aria-label="查找拓扑资产"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'192.0.2.100');input.dispatchEvent(new Event('input',{bubbles:true}));}`);await sleep(100);
  assert.equal(await run(`document.querySelectorAll('.topology-inventory tbody tr').length`),1);
  await run(`document.querySelector('.topology-inventory tbody tr td:last-child button').click()`);await sleep(150);
  assert.match(await run(`document.querySelector('.composer-context').textContent`),/192\.0\.2\.100/,'asset question must reference newly selected asset');
  await run(`document.querySelector('.workspace-switcher [role="tab"]').click()`);await sleep(100);
  const history=await run(`Object.keys(localStorage).filter(k=>k.endsWith('.instances')).flatMap(k=>JSON.parse(localStorage[k]))`);
  assert.equal(history.length,1,'deployment task retains its instance history');assert.equal(history[0].status,'running','a deployment task keeps its copied asset snapshot');
  await run(`[...document.querySelectorAll('.module-switcher button')].find(b=>b.textContent.includes('蜜点部署')).click()`);await click('新建部署任务');await sleep(100);
  assert.match(await run(`document.querySelector('.deployment-source-preview').textContent`),/更换网络.*2 台资产/,'deployment uses the newly imported topology snapshot');
  await click('创建蜜点部署任务');await sleep(100);
  assert.match(await run(`document.querySelector('.deployment-overview-intro').textContent`),/更换网络（2 台资产）/,'new deployment task keeps its selected input');
  assert.equal(await run(`document.querySelectorAll('.deployment-overview-instances tbody tr').length`),0,'new deployment task has independent instances');
  await run(`[...document.querySelectorAll('.module-switcher button')].find(b=>b.textContent.includes('归因分析')).click()`);await sleep(200);
  assert.match(await run(`document.querySelector('.module-sidebar-heading').textContent`),/归因分析/);
  assert.equal(await run(`!!document.querySelector('.sidebar .warehouse-nav')`),false,'analysis sidebar does not show deployment controls');
  assert.deepEqual(await run(`[...document.querySelectorAll('.sidebar .analysis-side-tabs button')].map(button=>button.textContent.trim())`),['溯源图谱','攻击链回放'],'analysis views live in its sidebar');
  await run(`document.querySelector('.analysis-side-tabs button:nth-child(2)').click()`);await sleep(100);
  assert.equal(await run(`document.querySelector('.analysis-side-tabs button:nth-child(2)').getAttribute('aria-selected')`),'true');
  assert.ok(await run(`document.body.textContent.includes('攻击链')`));
  await run(`document.querySelector('[aria-label="打开设置"]').click()`);await sleep(150);
  assert.ok(await run(`document.querySelector('dialog[aria-label="网页版设置"]').open`));
  assert.equal(await run(`document.querySelectorAll('input[type="password"]').length`),0);
  await run(`document.querySelector('[aria-label="关闭设置"]').click()`);
  await click('AI 聊天');await click('解释当前事件 ↗');await sleep(300);assert.ok(await run(`document.querySelectorAll('.chat-message').length>=3`));assert.equal(await run(`document.querySelector('[aria-label="AI 模式"]').options.length`),1);
  await click('新建体检任务');assert.equal(await run(`[...document.querySelectorAll('.task-entry')].filter(e=>e.getClientRects().length).length`),2);
  await win.reload();await sleep(500);assert.equal(await run(`[...document.querySelectorAll('.task-entry')].filter(e=>e.getClientRects().length).length`),2);
  assert.ok(await run(`Object.keys(localStorage).some(k=>k.startsWith('honeyagent.web.v1.'))`));
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  fs.writeFileSync('.local/browser-handoff.png',(await win.webContents.capturePage()).toPNG());
  console.log('PASS: standalone browser, root/subdirectory hosting, 2D/3D, deployment, analysis, settings, task persistence, no external requests');
  clearTimeout(timer);server.close();app.exit(0);
 }catch(e){console.error(e);clearTimeout(timer);server.close();app.exit(1)}
});
