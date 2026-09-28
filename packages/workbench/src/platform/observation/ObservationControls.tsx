import {useState} from 'react';
import {ApiError,RunClient} from '../../../../api-client/src/run-client.mjs';
import type {ServerRun,ObservationPreview} from '../../../../contracts/src/server-run';
import ObservationProgress from './ObservationProgress';
import EvidenceDraft from '../evidence/EvidenceDraft';
import {reviewEvidence} from '../../../../domain/evidence-review.mjs';
import type {Evidence} from '../../../../contracts/src/network';
import '../evidence/evidence.css';

type Request={kind:'upload';body:unknown}|{kind:'retry';batchId:string;body:{requestId:string;expectedVersion:number}};
export default function ObservationControls({client,run,disabled,onRun,onBusy}:{client:RunClient|null;run:ServerRun;disabled:boolean;onRun:(run:ServerRun)=>void;onBusy:(busy:boolean)=>void}){
 const [notice,setNotice]=useState('每个 JSON 文件是一批观测。相同文件可安全重试；任务范围以提交的计划为准。'),[pending,setPending]=useState<Request|null>(null);
 const [proposed,setProposed]=useState<{body:unknown;view:ObservationPreview}|null>(null);
 const current=reviewEvidence(run.topology?.raw),review=proposed?reviewEvidence(proposed.view.raw):null;
 async function preview(body:unknown){
  if(!client)return;onBusy(true);setProposed(null);
  try{const view:ObservationPreview=await client.previewObservations(run.id,body);reviewEvidence(view.raw);setProposed({body,view});setNotice('预览已生成，尚未保存。确认后服务端会再次校验并合并当时的最新数据。')}
  catch(error){setNotice((error as Error).message)}finally{onBusy(false)}
 }
 async function send(request:Request){
  if(!client)return;onBusy(true);setPending(request);
  try {
   const next:ServerRun=request.kind==='upload'?await client.observations(run.id,request.body):await client.retryAnalysis(run.id,request.batchId,request.body);
   onRun(next);setPending(null);if(request.kind==='upload')setProposed(null);setNotice(request.kind==='upload'?'本批已保存，拓扑已更新；分析由 Worker 独立进行。':'仅重试分析，已保存的资产与证据保持可用。');
  }catch(error){
   const definitive=error instanceof ApiError&&error.status>=400&&error.status<500;
   if(definitive&&!(error.status===409&&request.kind==='upload'))setPending(null);
   setNotice((error as Error).message+(definitive?'':' 结果未确认，使用下方按钮重试原请求。'));
   try{onRun(await client.get(run.id))}catch{}
  }finally{onBusy(false)}
 }
 async function upload(file?:File){
  if(!file)return;
  setProposed(null);
  try{if(file.size>2*1024*1024)throw Error('每批 JSON 不能超过 2 MB。');await preview(JSON.parse(await file.text()))}catch(error){setNotice((error as Error).message)}
 }
 async function retry(batchId:string){
  if(!client)return;onBusy(true);
  try{const current:ServerRun=await client.get(run.id);onRun(current);await send({kind:'retry',batchId,body:{requestId:crypto.randomUUID(),expectedVersion:current.revision}})}catch(error){setNotice((error as Error).message)}finally{onBusy(false)}
 }
 function template(){
  const ip=run.plan.scope[0],body={batchId:crypto.randomUUID(),source:'请填写实际来源',observedAt:new Date().toISOString(),assets:[{id:run.topology?.raw.assets.find(a=>a.ip===ip)?.id||'ip-'+ip,ip}],links:[],arp:[],fdb:[]};
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(body,null,2)],{type:'application/json'}));a.download='HoneyAgent-观测批次.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 }
 return <section className="observation-controls" aria-label="分批观测">
  <h3>分批观测 · 补充连接依据</h3><p>已有信息可以直接补充：预览影响，确认保存，再按证据更新拓扑。补充记录不会自动标记采集步骤完成或授予部署权限。{run.collection?.analysis==='siliconflow'?'本任务已启用模型分析，保存的补充记录也会发送至配置的模型。':''}</p>
  <details className="evidence-guidance"><summary>当前证据与待补充信息 · 规则检查</summary><p>邻居 {current.counts.neighbor} · ARP {current.counts.arp} · FDB {current.counts.fdb} · 通信 {current.counts.flow} · 路由 {current.counts.route}</p>{[...current.hints,...current.graph.warnings].map((hint,i)=><p key={i}>· {hint}</p>)}<p>可以先处理有证据的部分；缺口保留，后续补齐后重新推导。</p></details>
  <EvidenceDraft run={run} disabled={disabled||!!pending||run.plan.status==='cancelled'} onPreview={preview}/>
  <div className="server-actions"><button onClick={template}>下载观测格式</button><label className="file-button">导入观测批次<input aria-label="观测批次文件" type="file" accept=".json" disabled={disabled||!!pending||run.plan.status==='cancelled'} onChange={e=>{void upload(e.target.files?.[0]);e.target.value=''}}/></label>
   {pending&&<button disabled={disabled} onClick={()=>void send(pending)}>重试观测操作</button>}
   {pending&&<button disabled={disabled} onClick={()=>{setPending(null);setNotice('已关闭本机重试提示；已保存结果不会撤回。')}}>关闭重试提示</button>}
  </div><p role="status" className="observation-notice">{notice}</p>
  {proposed&&review&&<section className="observation-preview" aria-label="观测导入预览"><h4>入图预览 · 尚未保存</h4><p>资产 {current.graph.nodes.length} → {review.graph.nodes.length} · 关系 {current.graph.edges.length} → {review.graph.edges.length}</p><p>邻居 {review.counts.neighbor} · ARP {review.counts.arp} · FDB {review.counts.fdb} · 通信 {review.counts.flow} · 路由 {review.counts.route}</p><small>基于运行版本 {proposed.view.revision}；预览不冻结任务，保存时再次校验。{proposed.view.duplicate?'此批次已保存，确认只核对结果，不重复导入。':''}</small>
  {review.graph.edges.length>0&&<details><summary>查看关系与引用</summary>{review.graph.edges.map(e=><article key={e.id}><strong>{e.source} → {e.target} · {e.kind==='physical'?'邻居观测':e.kind==='inferred'?'推测可达':'通信观测'}</strong>{e.evidence.map((v:Evidence,i:number)=><p key={i}>{v.source} · {v.ref}<br/>{v.detail}</p>)}</article>)}</details>}
  {[...review.hints,...review.graph.warnings].map((hint,i)=><p key={i}>· {hint}</p>)}<div className="server-actions"><button className="primary" disabled={disabled||!!pending||run.plan.status==='cancelled'} onClick={()=>void send({kind:'upload',body:proposed.body})}>确认保存观测</button><button disabled={disabled||!!pending} onClick={()=>{setProposed(null);setNotice('预览已取消，未保存本批观测。')}}>取消本次预览</button></div></section>}
  <ObservationProgress topology={run.topology} disabled={disabled||!!pending||run.plan.status==='cancelled'} onRetry={id=>void retry(id)}/>
 </section>;
}
