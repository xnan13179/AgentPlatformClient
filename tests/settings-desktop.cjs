const {app,dialog}=require('electron');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const fixture=process.env.HONEYAGENT_SETTINGS_TEST_DIR,phase=process.env.HONEYAGENT_SETTINGS_TEST_PHASE;
assert.ok(fixture&&path.resolve(fixture).startsWith(path.resolve('.local')+path.sep));
app.setPath('userData',path.join(fixture,'profile'));
const file=path.join(fixture,'profile','model-credentials.json'),fake='synthetic-settings-not-a-live-key';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(check,label){const at=Date.now();while(Date.now()-at<12000){if(await check())return;await sleep(100)}throw Error('Timeout: '+label)}
const timeout=setTimeout(()=>app.exit(1),30000);
app.on('browser-window-created',(_,win)=>win.webContents.once('did-finish-load',async()=>{
 try{
  const run=async code=>{const body=code.startsWith('{')?code+';return {ok:true}':'return {ok:true,value:await ('+code+')}';const result=await win.webContents.executeJavaScript(`(async()=>{try{${body}}catch(e){return {ok:false,error:e.message}}})()`);if(!result.ok)throw Error('Settings UI: '+result.error);return result.value};
  const click=async text=>{await until(()=>run(`[...document.querySelectorAll('dialog[open] button')].some(b=>b.getClientRects().length&&!b.disabled&&(b.querySelector("strong")?.textContent.trim()||b.textContent.trim())===${JSON.stringify(text)})`),'button '+text);await run(`{const b=[...document.querySelectorAll('dialog[open] button')].find(b=>b.getClientRects().length&&(b.querySelector("strong")?.textContent.trim()||b.textContent.trim())===${JSON.stringify(text)});b.click()}`)};
  const fill=(label,value)=>run(`{const e=document.querySelector('[aria-label="'+${JSON.stringify(label)}+'"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));}`);
  await until(()=>run(`!!document.querySelector('[aria-label="打开设置"]')`),'settings button');
  await run(`document.querySelector('[aria-label="打开设置"]').click()`);await click('AI 设置');
  await until(()=>run(`!!document.querySelector('.settings-status')&&document.querySelector('.settings-status').textContent!=='正在读取本机配置…'`),'config loaded');
  if(phase==='save'){
   assert.equal((await run(`window.honeyagent.getConfig()`)).configured,false);
   await fill('模型 API Key',fake);await fill('模型 ID','fixture/settings-model');await sleep(100);await click('保存配置');
   await until(()=>run(`document.querySelector('.settings-status').textContent.includes('已加密保存')`),'encrypted save');
   assert.ok(fs.existsSync(file));assert.ok(!fs.readFileSync(file,'utf8').includes(fake));
  }else if(phase==='restore'){
   const config=await run(`window.honeyagent.getConfig()`);assert.equal(config.configured,true);assert.equal(config.remember,true);assert.equal(config.model,'fixture/settings-model');assert.ok(!JSON.stringify(config).includes(fake));
   assert.equal(await run(`document.querySelector('[aria-label="模型 API Key"]').value`),'');
   win.show();win.focus();await sleep(400);fs.writeFileSync(path.join(fixture,'settings.png'),(await win.webContents.capturePage()).toPNG());
   await click('后台分析配置');assert.match(await run(`document.querySelector('.server-config-help').textContent`),/\.env/);await click('AI 聊天');
   const envFile=path.join(fixture,'synthetic.env');fs.writeFileSync(envFile,'SILICONFLOW_API_KEY='+fake+'\nSILICONFLOW_MODEL=fixture/imported-model\n');
   dialog.showOpenDialog=async()=>({canceled:false,filePaths:[envFile]});await click('从 .env 导入聊天配置');
   await until(async()=>(await run(`window.honeyagent.getConfig()`)).model==='fixture/imported-model','env import');
   await click('清除已保存配置');await until(async()=>!(await run(`window.honeyagent.getConfig()`)).configured,'clear');assert.equal(fs.existsSync(file),false);
   await fill('模型 API Key',fake);await fill('模型 ID','fixture/session');await run(`document.querySelector('[aria-label="记住模型配置"]').click()`);await sleep(100);await click('保存配置');
   await until(async()=>(await run(`window.honeyagent.getConfig()`)).configured,'session save');assert.equal(fs.existsSync(file),false);
  }else assert.equal((await run(`window.honeyagent.getConfig()`)).configured,false);
  assert.ok(!await run(`JSON.stringify(localStorage).includes(${JSON.stringify(fake)})`));
  console.log('PASS: settings '+phase);clearTimeout(timeout);app.exit(0);
 }catch(error){console.error(error);clearTimeout(timeout);app.exit(1)}
}));
require('../apps/desktop/main.cjs');
