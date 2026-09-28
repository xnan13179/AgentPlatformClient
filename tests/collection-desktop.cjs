// Real collection UI/API with an explicitly injected synthetic worker. No probes.
const {app}=require('electron');
const {spawn}=require('node:child_process');
const {randomBytes}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),assert=require('node:assert/strict');
const server=path.resolve(process.env.AGENT_PLATFORM_SERVER||'../AgentPlatformServer');
const python=path.join(server,'.venv','Scripts','python.exe');
const fixture=path.resolve('.local','collection-e2e-'+Date.now());fs.mkdirSync(fixture,{recursive:true});
app.setPath('userData',path.join(fixture,'profile'));
const token=randomBytes(32).toString('hex');
const env={...process.env,HONEYAGENT_ENV_FILE:'',HONEYAGENT_DEV_TOKEN:token,HONEYAGENT_ALLOWED_CIDRS:'192.0.2.0/24',DATABASE_URL:'sqlite:///'+path.join(fixture,'runs.db').replaceAll('\\','/')};
const children=[],sleep=ms=>new Promise(r=>setTimeout(r,ms));
function start(args){const child=spawn(python,args,{cwd:server,env,windowsHide:true,stdio:'ignore'});children.push(child);return child}
function cleanup(){for(const child of children)if(child.exitCode===null)child.kill()}
async function until(check,label){const at=Date.now();while(Date.now()-at<15000){try{if(await check())return}catch{}await sleep(100)}throw Error('Timed out: '+label)}
app.on('will-quit',cleanup);const timer=setTimeout(()=>{cleanup();app.exit(1)},60000);
app.on('browser-window-created',(_,win)=>win.webContents.once('did-finish-load',async()=>{
 try{
  const run=code=>win.webContents.executeJavaScript(code);
  const click=text=>run(`{const b=[...document.querySelectorAll('button')].find(b=>b.getClientRects().length&&(b.querySelector("strong")?.textContent.trim()||b.textContent.trim())===${JSON.stringify(text)});if(!b)throw Error('Missing '+${JSON.stringify(text)});b.click()}`);
  const fill=(label,value)=>run(`{const e=document.querySelector('[aria-label="'+${JSON.stringify(label)}+'"]');const proto=e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));}`);
  const binding=()=>run(`Object.keys(localStorage).filter(k=>k.endsWith('.remoteRun')).map(k=>JSON.parse(localStorage[k])).find(Boolean)`);
  await until(()=>run(`!!document.querySelector('.graph-panel')`),'renderer');
  await click('新建拓扑任务');await click('检查设备或网段');await run(`{const e=document.querySelector('.server-connect');if(e)e.open=true;}`);await fill('服务端令牌',token);await sleep(100);await click('连接服务端');
  await until(()=>run(`!!document.querySelector('.setup-ready')||document.querySelector('.server-notice')?.textContent.includes('连接成功')`),'connect');
  await fill('采集目标','192.0.2.10\n192.0.2.11');await fill('采集端口','22,443');await fill('采集超时','1.5');await sleep(100);
  await click('检查范围并预览');await until(()=>run(`!!document.querySelector('.collection-preview')`),'preview');
  assert.match(await run(`document.querySelector('.collection-preview').textContent`),/2 个目标/);
  assert.match(await run(`document.querySelector('.collection-preview').textContent`),/1.5 秒/);
  await fill('采集超时','0.8');await sleep(100);assert.equal(await run(`!!document.querySelector('.collection-preview')`),false,'parameter edit invalidates prior confirmation');
  await click('检查范围并预览');await until(()=>run(`!!document.querySelector('.collection-preview')`),'updated preview');
  await run(`document.querySelector('[aria-label="确认采集范围"]').click()`);await sleep(100);await click('确认并开始检查');
  await until(async()=>(await binding())?.run.collection?.processed===2,'collection complete');
  const saved=await binding();assert.equal(saved.run.plan.executor,'tcp-connect');assert.equal(saved.run.collection.status,'partial');
  assert.equal(saved.run.topology.raw.assets.length,1);assert.equal(saved.run.topology.raw.flows.length,0);
  assert.equal(await run(`document.querySelectorAll('.space-node').length`),1,'only responding asset appears');
  assert.equal(await run(`document.querySelectorAll('.space-edge').length`),0,'TCP connection does not invent network edges');
  await run(`document.querySelector('[aria-label="关闭任务"]').click()`);win.show();win.focus();await sleep(300);
  fs.writeFileSync(path.join(fixture,'collection.png'),(await win.webContents.capturePage()).toPNG());
  await win.loadURL('about:blank');await win.loadFile(path.resolve('dist/index.html'));
  await until(()=>run(`!!document.querySelector('.collection-progress')`),'restore collection');
  assert.equal((await binding()).run.id,saved.run.id);
  assert.equal(await run(`document.querySelectorAll('.space-node').length`),1);
  await run(`document.querySelector('[aria-label="打开设置"]').click()`);await click('演示与试用');
  assert.equal(await run(`!!document.querySelector('.local-plan-options')`),false,'real task cannot be replaced with a demo');
  await click('返回当前任务');assert.match(await run(`document.querySelector('.server-run-summary').textContent`),/离线查看/);
  assert.equal((await binding()).run.id,saved.run.id,'settings navigation preserves run binding');
  console.log('PASS: scope preview, confirmed TCP task, actual-count progress, partial gaps, no invented edges and restart recovery');
  console.log('Fixture: '+fixture);clearTimeout(timer);cleanup();app.exit(0);
 }catch(error){console.error(error);clearTimeout(timer);cleanup();app.exit(1)}
}));
(async()=>{try{
 await new Promise((resolve,reject)=>{const socket=net.createServer();socket.once('error',()=>reject(Error('Port 8000 is in use')));socket.listen(8000,'127.0.0.1',()=>socket.close(resolve))});
 start(['-m','uvicorn','honeyagent.app:create_app','--factory','--host','127.0.0.1','--port','8000']);
 await until(async()=>(await fetch('http://127.0.0.1:8000/health')).ok,'API');
 start(['tests/collection_worker_fixture.py']);require('../apps/desktop/main.cjs');
}catch(error){console.error(error);clearTimeout(timer);cleanup();app.exit(1)}})();
