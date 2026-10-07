// Chromium without preload/Node integration, HTTP root and subdirectory hosting.
const {app,BrowserWindow}=require('electron');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.env.HONEYAGENT_WEB_DIST||'.local/module-check');
app.setPath('userData',path.resolve('.local/topology-smoke-'+Date.now()));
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
  await win.loadURL(base+'/');await sleep(400);
  // A disabled module's invalid state must not break the topology workspace.
  await run(`{localStorage.clear();localStorage.setItem('honeyagent.web.v1.tasks',JSON.stringify([{id:'isolation',title:'隔离测试',createdAt:new Date().toISOString()}]));localStorage.setItem('honeyagent.web.v1.active',JSON.stringify('isolation'));localStorage.setItem('honeyagent.web.v1.isolation.page',JSON.stringify('analysis'));localStorage.setItem('honeyagent.web.v1.isolation.cursor','999');localStorage.setItem('honeyagent.web.v1.isolation.filter',JSON.stringify('honey'));}`);
  await win.loadURL(base+'/');
  for(let attempt=0;attempt<30 && !await run(`!!document.querySelector('.module-switcher button, .recovery-screen')`);attempt++)await sleep(100);
  assert.equal(await run(`document.querySelectorAll('.module-switcher button').length`),1);
  assert.equal(await run(`document.querySelector('.module-switcher button').textContent.includes('网络拓扑')`),true);
  assert.equal(await run(`!!document.querySelector('.recovery-screen')`),false);
  assert.equal(await run(`document.querySelector('.app-shell').dataset.feature`),'topology');
  assert.equal(await run(`localStorage.getItem('honeyagent.web.v1.isolation.cursor')`),'999');
  assert.equal(await run(`document.querySelector('[aria-label="筛选资产"]').value`),'all');
  assert.equal(await run(`document.body.textContent.includes('在此配置蜜点')`),false);
  await click('恢复样例');await click('2D');await click('3D');
  await run(`document.querySelector('[data-node="web"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`);await sleep(100);
  assert.match(await run(`document.querySelector('.details-body').textContent`),/Web 业务入口/);
  await click('询问 AI：这个节点');
  await run(`document.querySelector('[aria-label="发送消息"]').click()`);await sleep(250);
  assert.match(await run(`document.querySelector('.chat-thread').textContent`),/10.10.30.80/);
  await run(`document.querySelector('.workspace-switcher button').click()`);await sleep(100);
  await run(`document.querySelector('[aria-label="打开设置"]').click()`);await click('演示与试用');await click('配置本地演示计划');await click('确认计划并开始');await sleep(1200);
  assert.equal(await run(`JSON.parse(localStorage.getItem('honeyagent.web.v1.isolation.executionPlan')).status`),'running');
  await run(`document.querySelector('[aria-label="打开设置"]').click()`);await click('演示与试用');await click('暂停演示');
  assert.equal(await run(`JSON.parse(localStorage.getItem('honeyagent.web.v1.isolation.executionPlan')).status`),'paused');
  await click('取消演示');await run(`document.querySelector('[aria-label="关闭任务"]').click()`);
  const dataset={version:1,label:'隔离导入',assets:[{id:'a',name:'合成网关',ip:'192.0.2.1',subnet:'192.0.2.0/24',type:'router'},{id:'b',name:'合成主机',ip:'192.0.2.2',subnet:'192.0.2.0/24',type:'server'}],neighbors:[{local:'a',remote:'b',localPort:'1',remotePort:'1',protocol:'LLDP'}]};
  await run(`{const input=document.querySelector('input[type="file"]'),transfer=new DataTransfer();transfer.items.add(new File([${JSON.stringify(JSON.stringify(dataset))}],'synthetic.json',{type:'application/json'}));input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));}`);await sleep(250);
  assert.equal(await run(`document.querySelectorAll('.space-node').length`),2);
  assert.equal(await run(`document.querySelectorAll('.space-edge').length`),1);
  await click('新建体检任务');
  await run(`{const buttons=[...document.querySelectorAll('.task-select')].filter(e=>e.getClientRects().length);buttons[1].click()}`);await sleep(150);
  assert.equal(await run(`[...document.querySelectorAll('.space-node')].filter(e=>e.getClientRects().length).length`),2);
  await win.loadURL(base+'/');await sleep(350);
  assert.equal(await run(`[...document.querySelectorAll('.space-node')].filter(e=>e.getClientRects().length).length`),2);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  fs.writeFileSync('.local/topology-workspace.png',(await win.webContents.capturePage()).toPNG());
  console.log('PASS: topology alone, disabled-module stale state, 2D/3D, selected-node chat, staged plan controls, evidence import, task isolation and reload');
  clearTimeout(timer);server.close();app.exit(0);
 }catch(e){console.error(e);console.error('Renderer errors:',errors);console.error('Page:',await run(`document.body.textContent.slice(0,1200)`).catch(()=>'<unavailable>'));clearTimeout(timer);server.close();app.exit(1)}
});
