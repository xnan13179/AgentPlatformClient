import {useEffect,useRef,useState} from 'react';
import {X,Info,Settings2,ShieldCheck,FileKey2} from 'lucide-react';
import type {AIConfig} from '../types';
import './settings.css';
const errorText=(e:unknown)=>e instanceof Error?e.message:String(e);
export default function AISettings({onClose,onConfig}:{onClose:()=>void;onConfig:(c:AIConfig)=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [key,setKey]=useState(''),[model,setModel]=useState(''),[models,setModels]=useState<string[]>([]),[status,setStatus]=useState('正在读取本机配置…'),[busy,setBusy]=useState(false),[remember,setRemember]=useState(true),[canPersist,setCanPersist]=useState(false),[configured,setConfigured]=useState(false),[tab,setTab]=useState<'chat'|'server'>('chat');
 function accept(c:AIConfig){onConfig(c);setModel(c.model);setConfigured(c.configured);setCanPersist(!!c.canPersist);setRemember(c.configured?!!c.remember:!!c.canPersist);setKey('')}
 useEffect(()=>{dialog.current?.showModal();window.honeyagent?.getConfig().then(c=>{accept(c);setStatus(c.warning||(c.configured?(c.remember?'已恢复本机加密保存的配置。':'当前配置仅在本次会话使用。'):'尚未配置密钥。'))}).catch(e=>setStatus(errorText(e)));},[]);
 async function save(){if(!window.honeyagent)return;setBusy(true);try{const c=await window.honeyagent.configure({...(key?{key}:{}),model,remember});accept(c);setStatus(c.remember?'已加密保存，下次启动自动恢复。':'已切换为本次会话使用，并移除原有持久配置。')}catch(e){setStatus(errorText(e))}finally{setBusy(false)}}
 async function fetchModels(){if(!window.honeyagent)return;setBusy(true);try{if(key){accept(await window.honeyagent.configure({key,model,remember}))}const m=await window.honeyagent.models();setModels(m);setStatus(`连接成功，读取到 ${m.length} 个模型。选择账号可用的模型后保存配置。`)}catch(e){setStatus(errorText(e))}finally{setBusy(false)}}
 async function importEnv(){if(!window.honeyagent)return;setBusy(true);try{const c=await window.honeyagent.importEnv(remember);accept(c);setStatus(c.configured?'聊天配置已就绪。导入不会修改源 .env 文件。':'未导入配置。')}catch(e){setStatus(errorText(e))}finally{setBusy(false)}}
 async function clear(){if(!window.honeyagent)return;setBusy(true);try{accept(await window.honeyagent.clearKey());setStatus('已清除客户端保存的密钥和模型。服务端 .env 不受影响。')}catch(e){setStatus(errorText(e))}finally{setBusy(false)}}
 return <dialog ref={dialog} aria-label="设置" className="settings-dialog" onCancel={onClose}>
  <div className="modal-title"><div><span className="eyebrow">PREFERENCES</span><h2><Settings2 size={22}/> 设置</h2></div><button className="icon-button" onClick={onClose} aria-label="关闭 AI 设置"><X size={19}/></button></div>
  <div className="settings-tabs" role="tablist" aria-label="设置分类"><button role="tab" aria-selected={tab==='chat'} className={tab==='chat'?'active':''} onClick={()=>setTab('chat')}>AI 聊天</button><button role="tab" aria-selected={tab==='server'} className={tab==='server'?'active':''} onClick={()=>setTab('server')}>后台分析配置</button></div>
  {tab==='chat'?<>
   <p className="dialog-description">配置硅基流动，用于节点问答、布点讨论和证据解读。</p>
   {!window.honeyagent&&<div className="notice amber-notice">请在 Windows 客户端中配置真实 AI；浏览器预览不保存密钥。</div>}
   <label>API 地址<input readOnly value="https://api.siliconflow.cn/v1"/></label>
   <label>API Key<input aria-label="模型 API Key" type="password" autoComplete="off" placeholder={configured?'已保存；留空保留，输入新密钥可替换':'在本机填写，不要发送到聊天中'} value={key} onChange={e=>setKey(e.target.value)} disabled={busy||!window.honeyagent}/></label>
   <div className="model-field"><label>模型 ID<input aria-label="模型 ID" list="model-options" placeholder="选择或填写硅基流动模型 ID" value={model} disabled={busy||!window.honeyagent} onChange={e=>setModel(e.target.value)}/><datalist id="model-options">{models.map(m=><option key={m} value={m}/>)}</datalist></label><button disabled={busy||!window.honeyagent||!key&&!configured} onClick={()=>void fetchModels()}>连接测试 / 模型列表</button></div>
   <label className="remember-model"><input aria-label="记住模型配置" type="checkbox" checked={remember} disabled={busy||!canPersist} onChange={e=>setRemember(e.target.checked)}/><span><ShieldCheck size={15}/> 记住配置 · 使用系统加密保存<small>{canPersist?'重启后自动恢复。取消勾选并保存，可改为仅本次会话使用。':'当前系统加密存储不可用，仅支持本次会话。'}</small></span></label>
   <button className="env-import" disabled={busy||!window.honeyagent} onClick={()=>void importEnv()}><FileKey2 size={15}/>从 .env 导入聊天配置</button>
   <div className="notice"><Info size={16}/><span>聊天内容发送到硅基流动；页面数据由聊天区开关控制。模型权限和费用以账号为准。密钥不会回显到页面或聊天记录。</span></div>
   <p className="settings-status" role="status">{status}</p>
   <div className="modal-actions"><button disabled={busy||!window.honeyagent} onClick={()=>void clear()}>清除已保存配置</button><button className="primary" disabled={busy||!window.honeyagent||!model.trim()||!key&&!configured} onClick={()=>void save()}>{busy?'处理中…':'保存配置'}</button></div>
  </>:<section className="server-config-help"><h3>让后台分析随服务启动</h3><p>在服务端目录复制 <code>.env.example</code> 为 <code>.env</code>，填写以下配置：</p><pre>{'SILICONFLOW_API_KEY=\nSILICONFLOW_MODEL=\nHONEYAGENT_ALLOWED_CIDRS='}</pre><p>API 和 Worker 启动时自动读取同一文件。修改后重启这两个进程；已有环境变量优先。</p><p>在真实采集任务中勾选“逐批调用硅基流动分析”，并确认允许发送观测，即可使用后台分析。</p><div className="notice"><Info size={16}/><span>桌面聊天与后台分析分别运行。桌面导入 .env 只复制模型配置，不会配置或重启远端服务。服务端访问令牌仍在“服务端任务”中填写。</span></div><p>.env 保存明文，仅放在本机并已被 Git 忽略；仓库只保留空模板。</p></section>}
 </dialog>;
}
