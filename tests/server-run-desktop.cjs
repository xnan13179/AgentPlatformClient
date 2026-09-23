// Local end-to-end test. Requires the sibling AgentPlatformServer virtual environment.
// Uses an isolated database/profile and synthetic plans; no real host operations.
const {app}=require('electron');
const {spawn}=require('node:child_process');
const {randomBytes}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),assert=require('node:assert/strict');
const server=path.resolve(process.env.AGENT_PLATFORM_SERVER||'../AgentPlatformServer');
const python=path.join(server,'.venv','Scripts','python.exe');
const fixture=path.resolve('.local','server-e2e-'+Date.now());fs.mkdirSync(fixture,{recursive:true});
app.setPath('userData',path.join(fixture,'profile'));
const token=randomBytes(32).toString('hex');
const env={...process.env,HONEYAGENT_DEV_TOKEN:token,DATABASE_URL:'sqlite:///'+path.join(fixture,'runs.db').replaceAll('\\','/')};
const children=[];let worker;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(check,label,timeout=15000){const start=Date.now();while(Date.now()-start<timeout){try{if(await check())return}catch{}await sleep(100)}throw Error('Timed out: '+label)}
function start(args){const child=spawn(python,args,{cwd:server,env,windowsHide:true,stdio:'ignore'});children.push(child);return child}
const get=async id=>{const r=await fetch('http://127.0.0.1:8000/api/v1/runs/'+id,{headers:{Authorization:'Bearer '+token}});assert.equal(r.status,200);return r.json()};
function cleanup(){for(const child of children){if(child.exitCode===null)child.kill()}}
app.on('will-quit',cleanup);
const timeout=setTimeout(()=>{console.error('Server integration timed out');cleanup();app.exit(1)},75000);
app.on('browser-window-created',(_,win)=>win.webContents.once('did-finish-load',async()=>{
 try{
  win.webContents.on('console-message',event=>{if(event.level==='error')console.error('Renderer:',event.message)});
  const run=code=>win.webContents.executeJavaScript(code);
  const click=text=>run(`{const b=[...document.querySelectorAll('button')].find(b=>b.getClientRects().length&&b.textContent.trim()===${JSON.stringify(text)});if(!b)throw Error('Missing button '+${JSON.stringify(text)});b.click()}`);
  const fill=(label,value)=>run(`{const e=document.querySelector('[aria-label="'+${JSON.stringify(label)}+'"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));}`);
  await until(()=>run(`!!document.querySelector('.graph-panel')`),'renderer');
  await click('服务端任务');await fill('服务端令牌',token);await sleep(100);await click('连接服务端');
  await until(()=>run(`document.querySelector('.server-notice').textContent.includes('连接成功')`),'connect');
  await click('提交当前计划到服务端');
  await until(()=>run(`!!document.querySelector('.server-run-summary')`),'create run');
  const binding=await run(`Object.keys(localStorage).filter(k=>k.endsWith('.remoteRun')).map(k=>JSON.parse(localStorage[k])).find(Boolean)`);
  assert.ok(binding?.run?.id);const id=binding.run.id;
  await until(async()=>(await get(id)).plan.elapsed>=2,'worker progress');
  const before=(await get(id)).plan.elapsed;
  await win.loadURL('about:blank');await sleep(3200);
  assert.ok((await get(id)).plan.elapsed>before,'worker must continue without the renderer');
  await win.loadFile(path.resolve('dist/index.html'));
  await until(()=>run(`!!document.querySelector('.graph-panel')`),'reopened renderer');
  await click('服务端任务');await fill('服务端令牌',token);await sleep(100);await click('连接服务端');
  await until(()=>run(`document.querySelector('.server-notice').textContent.includes('连接成功')`),'reconnect');
  const after=await run(`Object.keys(localStorage).filter(k=>k.endsWith('.remoteRun')).map(k=>JSON.parse(localStorage[k])).find(Boolean)`);
  assert.equal(after.run.id,id);assert.ok(after.run.plan.elapsed>before);
  assert.equal(await run(`Object.values(localStorage).some(v=>v.includes(${JSON.stringify(token)}))`),false,'token must not persist');
  const stopped=new Promise(resolve=>worker.once('exit',resolve));worker.kill();await stopped;
  const pausedTime=(await get(id)).plan.elapsed;await sleep(2100);assert.equal((await get(id)).plan.elapsed,pausedTime);
  worker=start(['-m','honeyagent.worker']);await until(async()=>(await get(id)).plan.elapsed>pausedTime,'worker restart');
  win.show();win.focus();await sleep(300);try{fs.writeFileSync(path.join(fixture,'server-run.png'),(await win.webContents.capturePage()).toPNG())}catch{}
  await click('取消任务');await until(async()=>(await get(id)).plan.status==='cancelled','cancel');
  console.log('PASS: server submission, independent worker, renderer restart/reconnect, worker restart, cancellation, token privacy');
  console.log('Fixture: '+fixture);clearTimeout(timeout);cleanup();app.exit(0);
 }catch(error){console.error(error);try{console.error('UI status:',await win.webContents.executeJavaScript("document.querySelector('.server-notice')?.textContent"))}catch{}clearTimeout(timeout);cleanup();app.exit(1)}
}));
(async()=>{
 try{
  await new Promise((resolve,reject)=>{const socket=net.createServer();socket.once('error',()=>reject(Error('Port 8000 is in use; stop your development API before this test')));socket.listen(8000,'127.0.0.1',()=>socket.close(resolve))});
  start(['-m','uvicorn','honeyagent.app:create_app','--factory','--host','127.0.0.1','--port','8000']);
  await until(async()=>{const r=await fetch('http://127.0.0.1:8000/health');return r.ok},'API startup');
  worker=start(['-m','honeyagent.worker']);require('../apps/desktop/main.cjs');
 }catch(error){console.error(error);clearTimeout(timeout);cleanup();app.exit(1)}
})();
