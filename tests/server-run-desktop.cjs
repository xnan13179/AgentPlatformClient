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
const env={...process.env,HONEYAGENT_ENV_FILE:'',HONEYAGENT_DEV_TOKEN:token,DATABASE_URL:'sqlite:///'+path.join(fixture,'runs.db').replaceAll('\\','/')};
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
  const click=async text=>{const query=`[...document.querySelectorAll(document.querySelector('dialog[open]')?'dialog[open] button':'button')].find(b=>b.getClientRects().length&&!b.disabled&&(b.querySelector("strong")?.textContent.trim()||b.textContent.trim())===${JSON.stringify(text)})`;await until(()=>run(`!!(${query})`),'enabled button '+text);await run(`(${query}).click()`)};
  const fill=(label,value)=>run(`{const e=document.querySelector('[aria-label="'+${JSON.stringify(label)}+'"]');const proto=e.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));}`);
  await until(()=>run(`!!document.querySelector('.graph-panel')`),'renderer');
  await run(`document.querySelector('[aria-label="打开设置"]').click()`);await click('平台连接');await run(`{const e=document.querySelector('.server-connect');if(e)e.open=true;}`);await fill('服务端令牌',token);await sleep(100);await click('连接服务端');
  await until(()=>run(`document.querySelector('.server-notice').textContent.includes('连接成功')`),'connect');
  await run(`document.querySelector('[aria-label="关闭任务"]').click()`);await run(`document.querySelector('[aria-label="打开设置"]').click()`);await click('演示与试用');await run(`document.querySelector('.server-advanced').open=true`);await click('提交演示计划到后台');
  await until(()=>run(`!!document.querySelector('.server-run-summary')`),'create run');
  const binding=await run(`Object.keys(localStorage).filter(k=>k.endsWith('.remoteRun')).map(k=>JSON.parse(localStorage[k])).find(Boolean)`);
  assert.ok(binding?.run?.id);const id=binding.run.id;
  const uploadBatch=async body=>{
   await run(`{const input=document.querySelector('[aria-label="观测批次文件"]');const transfer=new DataTransfer();transfer.items.add(new File([${JSON.stringify(JSON.stringify(body))}],'batch.json',{type:'application/json'}));input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));}`);
   await until(()=>run(`!!document.querySelector('.observation-preview')`),'observation preview');
   assert.ok(!(await get(id)).topology.batches.some(b=>b.id===body.batchId),'preview must not persist observations');
   await click('确认保存观测');
   await until(async()=>((await get(id)).topology?.batches||[]).some(b=>b.id===body.batchId),'observation saved');
   await until(()=>run(`!document.querySelector('[aria-label="观测批次文件"]').disabled`),'upload idle');
  };
  const makeBatch=extra=>({batchId:require('node:crypto').randomUUID(),source:'synthetic desktop fixture',observedAt:new Date().toISOString(),assets:[],links:[],...extra});
  await uploadBatch(makeBatch({links:[{id:'fixture-link',source:'fixture-a',target:'fixture-b',kind:'neighbor',protocol:'LLDP',localPort:'Gi0/1'}]}));
  await until(()=>run(`document.querySelectorAll('.space-node').length===0`),'pending endpoints do not invent nodes');
  await uploadBatch(makeBatch({assets:[{id:'fixture-a',ip:binding.run.plan.scope[0],name:'采集资产 A',type:'switch'}]}));
  await until(()=>run(`document.querySelectorAll('.space-node').length===1`),'first real observation node');
  await uploadBatch(makeBatch({assets:[{id:'fixture-b',ip:binding.run.plan.scope[1],name:'采集资产 B',type:'server',ports:[22]}]}));
  await until(()=>run(`document.querySelectorAll('.space-node').length===2&&document.querySelectorAll('.space-edge').length===1`),'late endpoint resolves connection');
  await until(async()=>(await get(id)).topology.batches.every(b=>b.status==='completed'),'independent batch analysis');
  assert.equal((await get(id)).topology.raw.assets.length,2);
  console.log('PASS: upload batches, empty pending graph, incremental nodes and evidence-backed edges');
  await uploadBatch(makeBatch({fdb:[{id:'fixture-fdb',switch:'fixture-a',port:'Gi0/1',mac:'00:11:22:33:44:55',vlan:10}]}));
  await until(()=>run(`document.querySelector('.evidence-guidance').textContent.includes('未匹配目标资产')`),'FDB gap');
  await run(`document.querySelector('.evidence-draft').open=true`);
  await fill('补充记录类型','arp');await sleep(100);await fill('补充记录来源','人工补充 · synthetic fixture');await fill('补充观察设备','fixture-a');await fill('补充目标IP',binding.run.plan.scope[1]);await fill('补充MAC地址','00:11:22:33:44:55');await fill('补充VLAN','10');await sleep(100);
  const batchCount=(await get(id)).topology.batches.length;
  await click('预览补充记录');await until(()=>run(`!!document.querySelector('.observation-preview')`),'manual preview');
  assert.equal((await get(id)).topology.batches.length,batchCount);
  assert.match(await run(`document.querySelector('.observation-preview').textContent`),/ARP 1 · FDB 1/);
  await click('取消本次预览');assert.equal((await get(id)).topology.batches.length,batchCount);
  await click('预览补充记录');await until(()=>run(`!!document.querySelector('.observation-preview')`),'manual second preview');
  await run(`document.querySelector('.observation-preview details').open=true;document.querySelector('.observation-preview').scrollIntoView({block:'center'})`);
  win.show();win.focus();await sleep(300);fs.writeFileSync(path.join(fixture,'evidence-preview.png'),(await win.webContents.capturePage()).toPNG());
  await click('确认保存观测');await until(async()=>(await get(id)).topology.batches.length===batchCount+1,'manual record saved');
  await until(()=>run(`!document.querySelector('.evidence-guidance').textContent.includes('未匹配目标资产')`),'gap resolved');
  await until(async()=>(await get(id)).topology.batches.every(b=>b.status==='completed'),'analysis catches up');
  const raw=(await get(id)).topology.raw;
  assert.equal(raw.arp.length,1);assert.equal(raw.fdb.length,1);
  const graph=(await import('../packages/domain/network.mjs')).default.infer(raw);
  assert.equal(graph.edges.length,1);assert.equal(graph.edges[0].evidence.length,3);
  console.log('PASS: preview without mutation, cancelled preview, manual ARP, FDB gap resolution and combined provenance');
  await until(async()=>(await get(id)).plan.elapsed>=2,'worker progress');
  const before=(await get(id)).plan.elapsed;
  await win.loadURL('about:blank');await sleep(3200);
  assert.ok((await get(id)).plan.elapsed>before,'worker must continue without the renderer');
  await win.loadFile(path.resolve('dist/index.html'));
  await until(()=>run(`!!document.querySelector('.graph-panel')`),'reopened renderer');
  await click('查看任务');await click('连接平台并同步');await run(`{const e=document.querySelector('.server-connect');if(e)e.open=true;}`);await fill('服务端令牌',token);await sleep(100);await click('连接服务端');
  await until(()=>run(`document.querySelector('.server-notice').textContent.includes('连接成功')`),'reconnect');await click('返回任务');
  const after=await run(`Object.keys(localStorage).filter(k=>k.endsWith('.remoteRun')).map(k=>JSON.parse(localStorage[k])).find(Boolean)`);
  assert.equal(after.run.id,id);assert.ok(after.run.plan.elapsed>before);assert.equal(after.run.topology.raw.assets.length,2);
  await until(()=>run(`document.querySelectorAll('.space-node').length===2`),'observation graph restored');
  assert.equal(await run(`Object.values(localStorage).some(v=>v.includes(${JSON.stringify(token)}))`),false,'token must not persist');
  const stopped=new Promise(resolve=>worker.once('exit',resolve));worker.kill();await stopped;
  const pausedTime=(await get(id)).plan.elapsed;await sleep(2100);assert.equal((await get(id)).plan.elapsed,pausedTime);
  const failedBatch=makeBatch({assets:[{id:'fixture-b',ip:binding.run.plan.scope[1],os:'Linux'}]});
  await uploadBatch(failedBatch);
  const failure=start(['-c',"import os; from honeyagent.store import Store; s=Store(os.environ['DATABASE_URL']); s.analyze_once(lambda _: (_ for _ in ()).throw(RuntimeError('synthetic failure'))); s.close()"]);
  const failedExit=await new Promise(resolve=>failure.once('exit',resolve));assert.equal(failedExit,0);
  await until(()=>run(`document.querySelector('.observation-controls').textContent.includes('仅重试本批分析')`),'failed batch visible');
  assert.equal(await run(`document.querySelectorAll('.space-node').length`),2,'analysis failure preserves graph');
  await click('仅重试本批分析');
  await until(async()=>(await get(id)).topology.batches.find(b=>b.id===failedBatch.batchId).status==='pending','retry queued');
  worker=start(['-m','honeyagent.worker']);await until(async()=>(await get(id)).plan.elapsed>pausedTime,'worker restart');
  await until(async()=>(await get(id)).topology.batches.find(b=>b.id===failedBatch.batchId).status==='completed','retry completes');
  assert.equal((await get(id)).topology.batches.find(b=>b.id===failedBatch.batchId).attempts,2);
  console.log('PASS: analysis failure preserves graph and UI retries only the failed batch');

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
