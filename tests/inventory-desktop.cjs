// Windows UI/API integration using only synthetic tables and an isolated database.
const {app}=require('electron');
const {spawn}=require('node:child_process');
const {randomBytes}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),assert=require('node:assert/strict');
const server=path.resolve('../AgentPlatformServer'),python=path.join(server,'.venv','Scripts','python.exe');
const fixture=path.resolve('.local','inventory-e2e-'+Date.now());fs.mkdirSync(fixture,{recursive:true});
app.setPath('userData',path.join(fixture,'profile'));
const token=randomBytes(32).toString('hex');
const env={...process.env,HONEYAGENT_ENV_FILE:'',HONEYAGENT_DEV_TOKEN:token,HONEYAGENT_ALLOWED_CIDRS:'192.0.2.0/24',DATABASE_URL:'sqlite:///'+path.join(fixture,'runs.db').replaceAll('\\','/')};
const children=[],sleep=ms=>new Promise(r=>setTimeout(r,ms));let apiProcess;
function start(args){const child=spawn(python,args,{cwd:server,env,windowsHide:true,stdio:'ignore'});children.push(child);return child}
function cleanup(){for(const child of children)if(child.exitCode===null)child.kill()}
async function until(check,label){const at=Date.now();while(Date.now()-at<15000){try{if(await check())return}catch{}await sleep(100)}throw Error('Timed out: '+label)}
app.on('will-quit',cleanup);const timer=setTimeout(()=>{cleanup();app.exit(1)},75000);
app.on('browser-window-created',(_,win)=>win.webContents.once('did-finish-load',async()=>{
 try{
  const run=code=>win.webContents.executeJavaScript(code);
  // Resolve buttons within the modal when one is open, avoiding controls behind it.
  const button=async text=>{const query=`[...document.querySelectorAll(document.querySelector('dialog[open]')?'dialog[open] button':'button')].find(b=>b.getClientRects().length&&!b.disabled&&(b.querySelector("strong")?.textContent.trim()||b.textContent.trim())===${JSON.stringify(text)})`;await until(()=>run(`!!(${query})`),'button '+text);await run(`(${query}).click()`)};
  const fill=(label,value)=>run(`{const e=document.querySelector('[aria-label="'+${JSON.stringify(label)}+'"]');const proto=e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));}`);
  const binding=()=>run(`Object.keys(localStorage).filter(k=>k.endsWith('.remoteRun')).map(k=>JSON.parse(localStorage[k])).find(Boolean)`);
  await until(()=>run(`!!document.querySelector('.graph-panel')`),'renderer');await button('恢复样例');
  for(const [width,height] of [[1500,960],[1366,768]]){
   win.setSize(width,height);await sleep(200);
   for(const view of ['2D','3D']){await button(view);await sleep(100);const bounds=await run(`{const g=document.querySelector('.graph-panel').getBoundingClientRect(),m=document.querySelector('.topology-workspace>.metric-strip').getBoundingClientRect(),c=document.querySelector('.topology-canvas').getBoundingClientRect();({graphBottom:g.bottom,metricsTop:m.top,canvasHeight:c.height})}`);assert.ok(bounds.metricsTop>=bounds.graphBottom-1,'metrics below topology');assert.ok(bounds.canvasHeight>=320,'topology retains priority on short windows');}
   win.show();win.focus();await sleep(1400);fs.writeFileSync(path.join(fixture,'topology-'+width+'.png'),(await win.webContents.capturePage()).toPNG());
  }
  win.setSize(1500,960);await button('新建拓扑任务');await button('读取平台电脑的网络信息');await run(`{const e=document.querySelector('.server-connect');if(e)e.open=true;}`);await fill('服务端令牌',token);await button('连接服务端');
  await until(()=>run(`!!document.querySelector('.setup-ready')||document.querySelector('.server-notice')?.textContent.includes('连接成功')`),'connect');
  await run(`document.querySelector('.inventory-start').open=true`);await fill('本机采集保存范围','192.0.2.10\n192.0.2.1');await button('检查范围并预览');
  await until(()=>run(`!!document.querySelector('.inventory-preview')`),'preview');
  await run(`document.querySelector('[aria-label="确认本机保存范围"]').click()`);await button('确认并开始读取');
  await until(async()=>(await binding())?.run.inventory?.processed===0,'created');
  await button('暂停');await until(async()=>(await binding())?.run.inventory?.status==='paused','paused');
  start(['tests/inventory_worker_fixture.py']);await sleep(700);assert.equal((await binding()).run.inventory.processed,0);
  await button('继续');await until(async()=>(await binding())?.run.inventory?.status==='partial','step failure');
  let saved=await binding();assert.equal(saved.run.inventory.steps[1].status,'failed');assert.equal(saved.run.topology.raw.assets.length,2);
  await button('仅重试路由与网关');await until(async()=>(await binding())?.run.inventory?.status==='completed','retry saved');
  saved=await binding();assert.equal(saved.run.inventory.steps[0].attempts,1);assert.equal(saved.run.inventory.steps[1].attempts,2);assert.equal(saved.run.topology.raw.routes.length,1);
  await run(`document.querySelector('[aria-label="关闭任务"]').click()`);await sleep(200);
  assert.equal(await run(`document.querySelectorAll('.space-node').length`),2);assert.equal(await run(`document.querySelectorAll('.space-edge').length`),0);
  fs.writeFileSync(path.join(fixture,'inventory-topology.png'),(await win.webContents.capturePage()).toPNG());
  apiProcess.kill();await new Promise(resolve=>apiProcess.once('exit',resolve));
  apiProcess=start(['-m','uvicorn','honeyagent.app:create_app','--factory','--host','127.0.0.1','--port','8000']);
  await until(async()=>(await fetch('http://127.0.0.1:8000/health')).ok,'API restart');
  await win.loadURL('about:blank');await win.loadFile(path.resolve('dist/index.html'));
  await until(()=>run(`!!document.querySelector('.inventory-progress')`),'renderer restart');
  assert.equal((await binding()).run.id,saved.run.id);assert.equal(await run(`document.querySelectorAll('.space-node').length`),2);
  await button('查看任务');await button('连接平台并同步');await run(`{const e=document.querySelector('.server-connect');if(e)e.open=true;}`);await fill('服务端令牌',token);await button('连接服务端');await until(()=>run(`!!document.querySelector('.setup-ready')||document.querySelector('.server-notice')?.textContent.includes('连接成功')`),'reconnect');
  assert.equal((await binding()).run.inventory.steps[1].attempts,2);
  console.log('PASS: topology-first layout at two Windows sizes; local inventory preview, pause/resume, partial failure, isolated retry, no invented edges, API/client restart');
  console.log('Fixture: '+fixture);clearTimeout(timer);cleanup();app.exit(0);
 }catch(error){console.error(error);clearTimeout(timer);cleanup();app.exit(1)}
}));
(async()=>{try{
 await new Promise((resolve,reject)=>{const socket=net.createServer();socket.once('error',()=>reject(Error('Port 8000 is in use')));socket.listen(8000,'127.0.0.1',()=>socket.close(resolve))});
 apiProcess=start(['-m','uvicorn','honeyagent.app:create_app','--factory','--host','127.0.0.1','--port','8000']);
 await until(async()=>(await fetch('http://127.0.0.1:8000/health')).ok,'API');require('../apps/desktop/main.cjs');
}catch(error){console.error(error);clearTimeout(timer);cleanup();app.exit(1)}})();
