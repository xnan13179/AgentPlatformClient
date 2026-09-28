// Windows UI acceptance; synthetic Agent protocol messages only, never OS collection.
const {app}=require('electron');
const {spawn}=require('node:child_process');
const {randomBytes}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),assert=require('node:assert/strict');
const server=path.resolve('../AgentPlatformServer'),python=path.join(server,'.venv','Scripts','python.exe');
const fixture=path.resolve('.local','agent-e2e-'+Date.now());fs.mkdirSync(fixture,{recursive:true});
app.setPath('userData',path.join(fixture,'profile'));
const token=randomBytes(32).toString('hex'),secret=randomBytes(32).toString('hex');
const env={...process.env,HONEYAGENT_ENV_FILE:'',HONEYAGENT_DEV_TOKEN:token,HONEYAGENT_ALLOWED_CIDRS:'192.0.2.0/24',DATABASE_URL:'sqlite:///'+path.join(fixture,'runs.db').replaceAll('\\','/')};
const children=[],sleep=ms=>new Promise(r=>setTimeout(r,ms));let apiProcess;
function start(args){const p=spawn(python,args,{cwd:server,env,windowsHide:true,stdio:'ignore'});children.push(p);return p}
function cleanup(){for(const p of children)if(p.exitCode===null)p.kill()}
async function until(check,label){const at=Date.now();while(Date.now()-at<20000){try{if(await check())return}catch{}await sleep(100)}throw Error('Timed out: '+label)}
async function protocol(id,action,body={}){const response=await fetch('http://127.0.0.1:8000/agent-protocol/v1/agents/'+id+'/'+action,{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal(response.status,200,'protocol '+action);return response.json()}
const rows={discovery:[{interface:7,ip:'192.0.2.10',prefix:24,name:'Synthetic NIC',mac:'02:11:22:33:44:10',state:'Preferred'}],services:[{interface:7,destination:'0.0.0.0/0',nextHop:'192.0.2.1',metric:25}],connections:[{interface:7,ip:'192.0.2.1',mac:'02:11:22:33:44:01',state:'Stale'}]};
app.on('will-quit',cleanup);const timer=setTimeout(()=>{cleanup();app.exit(1)},100000);
app.on('browser-window-created',(_,win)=>win.webContents.once('did-finish-load',async()=>{
 try{
  const run=code=>win.webContents.executeJavaScript(code);
  const button=async text=>{const q=`[...document.querySelectorAll('dialog[open] button')].find(b=>b.getClientRects().length&&!b.disabled&&(b.querySelector("strong")?.textContent.trim()||b.textContent.trim())===${JSON.stringify(text)})`;await until(()=>run(`!!(${q})`),'button '+text);await run(`(${q}).click()`)};
  const fill=(label,value)=>run(`{const e=document.querySelector('[aria-label="'+${JSON.stringify(label)}+'"]');const proto=e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:e.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));}`);
  const binding=()=>run(`Object.keys(localStorage).filter(k=>k.endsWith('.remoteRun')).map(k=>JSON.parse(localStorage[k])).find(Boolean)`);
  await until(()=>run(`!!document.querySelector('.graph-panel')`),'renderer');win.setSize(1500,960);
  await run(`document.querySelector('[aria-label="打开设置"]').click()`);await button('平台连接');await fill('服务端令牌',token);await button('连接服务端');
  await until(()=>run(`document.querySelector('.server-notice').textContent.includes('连接成功')`),'connect');
  await run(`document.querySelector('[aria-label="关闭任务"]').click()`);await run(`document.querySelector('[aria-label="打开设置"]').click()`);await button('采集电脑');await run(`document.querySelector('.agent-enroll-form').open=true`);
  await fill('Agent 名称','测试采集节点');await fill('Agent 授权范围','192.0.2.10\n192.0.2.1');await button('创建接入身份');
  await until(()=>run(`!!document.querySelector('[aria-label="Agent 接入码"]')`),'enrollment created');
  const enrollment=await run(`({id:document.querySelector('[aria-label="Agent ID"]').value,code:document.querySelector('[aria-label="Agent 接入码"]').value})`);
  assert.equal(await run(`document.querySelector('[aria-label="Agent 接入码"]').type`),'password');
  assert.equal(await run(`JSON.stringify(localStorage).includes(${JSON.stringify(enrollment.code)})`),false);
  await protocol(enrollment.id,'register',{enrollmentSecret:enrollment.code,agentSecret:secret,hostname:'synthetic-agent-machine',version:'0.1.0',platform:'windows',capabilities:['windows-inventory-v1']});
  await until(()=>run(`!!document.querySelector('.agent-status.online')`),'agent online');
  await run(`document.querySelector('[aria-label="关闭任务"]').click()`);await run(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='新建拓扑任务').click()`);await button('读取已接入电脑的网络信息');await until(()=>run(`document.querySelector('[aria-label="采集 Agent"]').options.length===2`),'available computer');assert.equal(await run(`!!document.querySelector('.agent-enroll-form')`),false,'task setup excludes enrollment');await fill('采集 Agent',enrollment.id);await button('检查范围并预览');
  await until(()=>run(`!!document.querySelector('.agent-preview')`),'remote preview');
  assert.equal(await run(`document.querySelector('.agent-preview').textContent.includes('synthetic-agent-machine')`),true);
  win.show();win.focus();await sleep(300);fs.writeFileSync(path.join(fixture,'agent-preview.png'),(await win.webContents.capturePage()).toPNG());
  await run(`document.querySelector('[aria-label="确认 Agent 采集范围"]').click()`);await button('确认并开始读取');
  await until(async()=>(await binding())?.run.plan.executor==='windows-agent','remote run created');
  await button('暂停');await until(async()=>(await binding())?.run.inventory.status==='paused','paused');
  assert.equal((await protocol(enrollment.id,'poll')).command,null);
  await button('继续');await until(async()=>(await binding())?.run.inventory.status==='running','resumed');
  let command=(await protocol(enrollment.id,'poll')).command;
  const saved={commandId:command.id,observedAt:new Date().toISOString(),outcome:'completed',rows:rows.discovery};
  await protocol(enrollment.id,'results',saved);assert.equal((await protocol(enrollment.id,'results',saved)).replayed,true);
  await until(async()=>(await binding())?.run.inventory.processed===1,'first saved');
  apiProcess.kill();await new Promise(resolve=>apiProcess.once('exit',resolve));
  apiProcess=start(['-m','uvicorn','honeyagent.app:create_app','--factory','--host','127.0.0.1','--port','8000']);await until(async()=>(await fetch('http://127.0.0.1:8000/health')).ok,'API restart');
  command=(await protocol(enrollment.id,'poll')).command;assert.equal(command.stepId,'services');
  await protocol(enrollment.id,'results',{commandId:command.id,observedAt:new Date().toISOString(),outcome:'failed',errorCode:'read_failed',rows:[]});
  command=(await protocol(enrollment.id,'poll')).command;assert.equal(command.stepId,'connections');
  await protocol(enrollment.id,'results',{commandId:command.id,observedAt:new Date().toISOString(),outcome:'completed',rows:rows.connections});
  await until(async()=>(await binding())?.run.inventory.status==='partial','partial result');
  // Wait for background observation analysis to stop advancing the optimistic run revision.
  // This scenario verifies step retry; concurrent command conflicts are a separate API behavior.
  await until(async()=>{const latest=await binding();const batches=latest?.run.topology.batches||[];return batches.length===2&&batches.every(b=>['completed','failed'].includes(b.status))},'batch analysis settled before retry');
  await button('仅重试路由与网关');await until(async()=>(await binding())?.run.inventory.steps[1].status==='pending','retry queued');command=(await protocol(enrollment.id,'poll')).command;assert.equal(command.attempt,2);
  await protocol(enrollment.id,'results',{commandId:command.id,observedAt:new Date().toISOString(),outcome:'completed',rows:rows.services});
  await until(async()=>(await binding())?.run.inventory.status==='completed','remote completed');
  const final=await binding();assert.equal(final.run.inventory.steps[0].attempts,1);assert.equal(final.run.topology.batches.length,3);
  await run(`document.querySelector('[aria-label="关闭任务"]').click()`);await sleep(200);
  assert.equal(await run(`document.querySelectorAll('.space-node').length`),2);assert.equal(await run(`document.querySelectorAll('.space-edge').length`),0);
  assert.equal(await run(`JSON.stringify(localStorage).includes(${JSON.stringify(enrollment.code)})`),false);
  await win.loadURL('about:blank');await win.loadFile(path.resolve('dist/index.html'));await until(()=>run(`!!document.querySelector('.inventory-progress')`),'client restore');
  assert.equal((await binding()).run.id,final.run.id);
  await run(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='查看任务').click()`);await button('连接平台并同步');await run(`{const e=document.querySelector('.server-connect');if(e)e.open=true;}`);await fill('服务端令牌',token);await button('连接服务端');
  await until(()=>run(`document.querySelector('.server-notice').textContent.includes('连接成功')`),'reconnect');
  await run(`document.querySelector('[aria-label="关闭任务"]').click()`);await run(`document.querySelector('[aria-label="打开设置"]').click()`);await button('采集电脑');await run(`window.confirm=()=>true;undefined`);await until(()=>run(`!!document.querySelector('.agent-list article')`),'registered machine restored');
  assert.equal(await run(`!!document.querySelector('[aria-label="Agent 接入码"]')`),false);
  await button('撤销身份');await until(()=>run(`!!document.querySelector('.agent-status.revoked')`),'revoked');
  const rejected=await fetch('http://127.0.0.1:8000/agent-protocol/v1/agents/'+enrollment.id+'/heartbeat',{method:'POST',headers:{Authorization:'Bearer '+secret}});assert.equal(rejected.status,401);
  console.log('PASS: Agent enrollment UI, masked transient code, machine preview, pause/resume, API restart, step retry, result deduplication, client restore and revoke');console.log('Fixture: '+fixture);
  clearTimeout(timer);cleanup();app.exit(0);
 }catch(e){console.error(e);try{console.error('Server notice:',await win.webContents.executeJavaScript(`document.querySelector('.server-notice')?.textContent`))}catch{}clearTimeout(timer);cleanup();app.exit(1)}
}));
(async()=>{try{
 await new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',()=>reject(Error('Port 8000 is in use')));s.listen(8000,'127.0.0.1',()=>s.close(resolve))});
 apiProcess=start(['-m','uvicorn','honeyagent.app:create_app','--factory','--host','127.0.0.1','--port','8000']);await until(async()=>(await fetch('http://127.0.0.1:8000/health')).ok,'API');start(['-m','honeyagent.worker']);require('../apps/desktop/main.cjs');
}catch(e){console.error(e);clearTimeout(timer);cleanup();app.exit(1)}})();
