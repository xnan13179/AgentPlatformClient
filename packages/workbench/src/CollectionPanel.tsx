import {useState} from 'react';
import type {CollectionRequest,CollectionView,ServerRun} from '../../contracts/src/server-run';
import {RunClient} from '../../api-client/src/run-client.mjs';

type Preview={targets:string[];ports:number[];timeout:number;analysis:string;executionPoint:string;capabilities:string[];gaps:string[]};
export function CollectionStart({client,task,disabled,onBusy,onRun}:{client:RunClient|null;task:{id:string;title:string};disabled:boolean;onBusy:(value:boolean)=>void;onRun:(run:ServerRun)=>void}){
 const [timeout,setTimeoutValue]=useState('1');
 const [targets,setTargets]=useState(''),[ports,setPorts]=useState('22,80,443'),[model,setModel]=useState(false),[consent,setConsent]=useState(false),[confirmed,setConfirmed]=useState(false);
 const [prepared,setPrepared]=useState<{body:CollectionRequest;preview:Preview}|null>(null),[notice,setNotice]=useState('由服务端 Worker 所在主机发起 TCP 连接。每次最多 64 个目标、8 个端口，不登录主机。');
 function edit(change:()=>void){change();setPrepared(null);setConfirmed(false)}
 async function preview(){
  if(!client)return;onBusy(true);
  try{
   if(!timeout.trim()||!Number.isFinite(Number(timeout))||Number(timeout)<0.2||Number(timeout)>2)throw Error('每端口超时须为 0.2–2 秒。');
   const body:CollectionRequest={requestId:crypto.randomUUID(),conversationId:task.id,title:task.title,targets:targets.trim().split(/[\s,，]+/).filter(Boolean),ports:ports.split(/[\s,，]+/).filter(Boolean).map(Number),timeout:Number(timeout),analysis:model?'siliconflow':'rules',allowExternalAnalysis:consent};
   const result:Preview=await client.previewCollection(body);setPrepared({body,preview:result});setNotice('范围与能力预检通过。核对展开后的目标，再确认启动。');
  }catch(error){setPrepared(null);setNotice((error as Error).message)}finally{onBusy(false)}
 }
 async function start(){
  if(!client||!prepared||!confirmed)return;onBusy(true);
  try{onRun(await client.createCollection(prepared.body));setNotice('采集已创建，等待 Worker 逐台处理。')}
  catch(error){setNotice((error as Error).message+'；可用相同任务编号重试启动。')}
  finally{onBusy(false)}
 }
 return <details className="collection-start" open><summary>真实 TCP 采集</summary>
  <p>{notice}</p><label>目标 IPv4 / CIDR<textarea aria-label="采集目标" placeholder="填写本次授权的 IP 或小网段，逗号或换行分隔" value={targets} disabled={disabled} onChange={e=>edit(()=>setTargets(e.target.value))}/></label>
  <label>指定端口<input aria-label="采集端口" value={ports} disabled={disabled} onChange={e=>edit(()=>setPorts(e.target.value))}/></label>
  <label>每端口超时（秒）<input aria-label="采集超时" type="number" min="0.2" max="2" step="0.1" value={timeout} disabled={disabled} onChange={e=>edit(()=>setTimeoutValue(e.target.value))}/></label>
  <label className="collection-choice"><input type="checkbox" checked={model} disabled={disabled} onChange={e=>edit(()=>setModel(e.target.checked))}/>逐批调用硅基流动分析</label>
  {model&&<label className="collection-choice"><input type="checkbox" checked={consent} disabled={disabled} onChange={e=>edit(()=>setConsent(e.target.checked))}/>允许将本次资产 IP、端口与观测来源发送至硅基流动；服务端需配置模型密钥。</label>}
  <button disabled={disabled||!targets.trim()||model&&!consent} onClick={()=>void preview()}>预检采集范围</button>
  {prepared&&<div className="collection-preview"><strong>{prepared.preview.targets.length} 个目标 · {prepared.preview.ports.join(' / ')} 端口</strong><p>{prepared.preview.executionPoint} · 每端口超时 {prepared.preview.timeout} 秒</p><pre>{prepared.preview.targets.join('\n')}</pre>{prepared.preview.gaps.map(g=><p key={g}>· {g}</p>)}<label className="collection-choice"><input aria-label="确认采集范围" type="checkbox" checked={confirmed} disabled={disabled} onChange={e=>setConfirmed(e.target.checked)}/>以上目标属于本次授权范围</label><button className="primary" disabled={disabled||!confirmed} onClick={()=>void start()}>确认并启动 TCP 采集</button></div>}
 </details>;
}

export function CollectionProgress({value,compact=false}:{value:CollectionView;compact?:boolean}){
 const labels={open:'开放',closed:'拒绝连接',timeout:'超时',error:'失败'},status={running:'采集中',paused:'已暂停',completed:'检查结束',partial:'检查结束 · 存在缺口',cancelled:'已取消'};
 return <details className="collection-progress" open={compact?undefined:true}><summary>{status[value.status]} · {value.processed}/{value.targets.length} 台已处理</summary><p>{value.executionPoint}{value.activeTarget?' · 当前目标 '+value.activeTarget:''}</p>
  <div className="job-track"><i style={{width:(value.processed/value.targets.length*100)+'%'}}/></div>
  <div className="collection-results">{value.results.map(row=><details key={row.target}><summary>{row.target} · {row.ports.map(p=>p.port+' '+labels[p.status]).join(' / ')}</summary><p>{row.note}</p></details>)}</div>
 </details>;
}
