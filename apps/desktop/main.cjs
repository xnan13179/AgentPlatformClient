const {app,BrowserWindow,ipcMain,Menu,dialog}=require('electron');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {makeRequest,consumeSSE}=require('./protocol.cjs');
const BASE='https://api.siliconflow.cn/v1';
let win,key='',model='';const requests=new Map();
const entry=pathToFileURL(path.join(__dirname,'../../dist/index.html')).href;
const config=()=>({configured:!!key,model,available:true});
function trusted(event){if(!win||event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame||event.senderFrame.url.split('#')[0]!==entry)throw Error('来源未授权。');}
function handle(name,fn){ipcMain.handle(name,(event,...args)=>{trusted(event);return fn(event,...args);});}
handle('ai:config',()=>config());
handle('ai:configure',(_,v)=>{if(!v||typeof v.model!=='string'||v.model.length>160)throw Error('模型 ID 无效。');if(v.key!==undefined){if(typeof v.key!=='string'||v.key.length<8||v.key.length>1000||/[\r\n]/.test(v.key))throw Error('API Key 格式无效。');key=v.key.trim();}model=v.model.trim();return config();});
handle('ai:clear',()=>{for(const c of requests.values())c.abort();key='';return config();});
handle('ai:models',async()=>{if(!key)throw Error('请先保存 API Key。');try{const r=await fetch(BASE+'/models?type=text&sub_type=chat',{headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('HTTP '+r.status);const j=await r.json();return (j.data||[]).filter(x=>typeof x.id==='string').map(x=>x.id).slice(0,1000);}catch(e){throw Error('读取模型列表失败：'+(e.message.startsWith('HTTP')?e.message:'连接超时或网络不可用'));}});
handle('ai:cancel',(_,id)=>{requests.get(id)?.abort();});
handle('ai:chat',async(event,input)=>{
 if(!key||!model)throw Error('请先配置硅基流动密钥和模型。');
 if(requests.size)throw Error('已有回答正在生成，请先停止。');
 const payload=makeRequest(input,model),controller=new AbortController();requests.set(input.id,controller);
 const send=data=>{if(!event.sender.isDestroyed())event.sender.send('ai:event',{id:input.id,...data});};
 const timeout=setTimeout(()=>controller.abort('timeout'),120000);
 try{const r=await fetch(BASE+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify(payload),signal:controller.signal});
 if(!r.ok){const labels={401:'密钥无效或已失效',403:'账号没有该模型权限',402:'余额或额度不足',404:'模型不存在，请核对 ID',429:'请求频率或额度达到限制'};throw Error(labels[r.status]||'模型服务错误 HTTP '+r.status);}
 if(!r.body)throw Error('模型服务没有返回内容。');
 await consumeSSE(r.body,delta=>send({delta}));send({done:true});
 }catch(e){send({error:controller.signal.aborted?(controller.signal.reason==='timeout'?'回答超时，请重试。':'已停止生成。'):(e.message||'请求失败，请检查网络。'),done:true});}
 finally{clearTimeout(timeout);requests.delete(input.id);}
});
app.whenReady().then(()=>{Menu.setApplicationMenu(null);win=new BrowserWindow({width:1500,height:960,minWidth:1000,minHeight:680,backgroundColor:'#070b12',title:'HoneyAgent',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true}});win.webContents.on('render-process-gone',async(_,details)=>{if(!win||win.isDestroyed()||details.reason==='clean-exit')return;const target=win;const answer=await dialog.showMessageBox(target,{type:'error',title:'HoneyAgent 界面已停止',message:'界面进程意外停止，已保存的任务记录仍保留。',detail:'退出原因：'+details.reason+'。重新加载后可选择 2D 视图。',buttons:['重新加载','关闭客户端'],defaultId:0,cancelId:1});if(target.isDestroyed())return;if(answer.response===0)target.reload();else target.close();});win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',(e,url)=>{if(url.split('#')[0]!==entry)e.preventDefault();});win.webContents.session.setPermissionRequestHandler((_,__,cb)=>cb(false));win.loadFile(path.join(__dirname,'../../dist/index.html'));win.on('closed',()=>{for(const c of requests.values())c.abort();key='';win=null;});});
app.on('window-all-closed',()=>app.quit());
