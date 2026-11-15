const test=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const path=require('node:path');const {pathToFileURL}=require('node:url');
test('desktop bridge keeps key private, rejects foreign frames, streams and clears credentials',async()=>{
 const handlers={},sent=[],calls=[];let window;const dir=path.resolve(__dirname,'../../../apps/desktop');
 class Window {constructor(options){this.options=options;this.webContents={mainFrame:{url:pathToFileURL(path.resolve(dir,'../../dist/index.html')).href},setWindowOpenHandler:()=>{},on:()=>{},session:{setPermissionRequestHandler:()=>{}},isDestroyed:()=>false,send:(name,data)=>sent.push(data)};window=this;}loadFile(){}on(){}}
 const saved={key:'',model:''};const store={config:()=>({configured:!!saved.key,model:saved.model,available:true}),get:()=>saved,load:async()=>{},configure:async v=>Object.assign(saved,v),clear:async()=>{saved.key=''}};
 const electron={app:{getPath:()=>'.unused-test-profile',whenReady:()=>Promise.resolve(),on:()=>{},quit:()=>{}},BrowserWindow:Window,ipcMain:{handle:(name,fn)=>handlers[name]=fn},Menu:{setApplicationMenu:()=>{}}};
 const globals={process:{env:{}},TextDecoder,Buffer,AbortController,AbortSignal,setTimeout,clearTimeout,fetch:async(url,options)=>{calls.push({url,options});return {ok:true,body:(async function*(){yield Buffer.from('data: {"choices":[{"delta":{"content":"测试回复"}}]}\n\ndata: [DONE]\n')})()}}};
 const cache=new Map();
 function load(file) {
  if(file===path.join(dir,'services','credentials.cjs'))return {createCredentials:()=>store};
  if(cache.has(file))return cache.get(file).exports;
  const module={exports:{}};cache.set(file,module);
  const context={...globals,module,exports:module.exports,__dirname:path.dirname(file),require:name=>name==='electron'?electron:name.startsWith('.')?load(path.resolve(path.dirname(file),name)):require(name)};
  vm.runInNewContext(fs.readFileSync(file,'utf8'),context,{filename:file});
  return module.exports;
 }
 load(path.join(dir,'main.cjs'));await new Promise(resolve=>setImmediate(resolve));
 const event={sender:window.webContents,senderFrame:window.webContents.mainFrame};
 assert.equal(window.options.webPreferences.nodeIntegration,false);assert.equal(window.options.webPreferences.contextIsolation,true);assert.equal(window.options.webPreferences.sandbox,true);
 assert.throws(()=>handlers['ai:config']({sender:{},senderFrame:{}}),/未授权/);
 const c=await handlers['ai:configure'](event,{key:'test-key-not-real',model:'test/model'});assert.equal(c.configured,true);assert.equal('key' in c,false);
 await handlers['ai:chat'](event,{id:'unit-1',messages:[{role:'user',content:'hello'}],context:''});assert.equal(calls[0].url,'https://api.siliconflow.cn/v1/chat/completions');assert.equal(calls[0].options.headers.Authorization,'Bearer test-key-not-real');assert.equal(sent[0].delta,'测试回复');assert.equal(sent.at(-1).done,true);assert.ok(!JSON.stringify(sent).includes('test-key'));
 assert.equal((await handlers['ai:clear'](event)).configured,false);await assert.rejects(handlers['ai:chat'](event,{id:'unit-2',messages:[],context:''}),/配置/);
});
