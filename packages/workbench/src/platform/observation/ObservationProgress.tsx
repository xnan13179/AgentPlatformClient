import type {ObservationTopology} from '../../../../contracts/src/server-run';

const labels={pending:'分析排队中',running:'分析进行中',completed:'分析完成',failed:'分析失败 · 观测已保留'};
export default function ObservationProgress({topology,onRetry,disabled=false,compact=false}:{topology?:ObservationTopology;onRetry?:(id:string)=>void;disabled?:boolean;compact?:boolean}){
 if(!topology?.batches.length)return null;
 const batches=topology.batches,complete=batches.filter(b=>b.status==='completed').length,failed=batches.filter(b=>b.status==='failed').length;
 return <details className="observation-progress" open={compact?undefined:true}>
  <summary>观测进度 · {batches.length} 批已保存 · {topology.raw.assets.length} 台资产 · {complete} 批已分析{failed>0&&` · ${failed} 批分析待处理`}</summary>
  <p>结果收到即保存并更新画布；批次分析独立执行。缺少端点的连接证据等待后续批次补齐。</p>
  <div className="observation-batches">{[...batches].reverse().map(batch=><article key={batch.id} data-batch={batch.id}>
   <header><strong>{batch.source} · {batch.mode==='siliconflow'?'AI 解读':'规则分析'}</strong><span className={'status-pill '+(batch.status==='failed'?'amber':batch.status==='completed'?'green':'blue')}>{labels[batch.status]}</span></header>
   <small>{new Date(batch.observedAt).toLocaleString('zh-CN')} · 批次 {batch.id.slice(0,8)}</small>
   <div className="observation-stages"><span>✓ 格式与范围校验</span><span>✓ 保存 {batch.assetCount} 条资产 / {batch.linkCount} 条证据</span><span>{labels[batch.status]}</span></div>
   {batch.summary&&<p>{batch.mode==='siliconflow'&&<small>{batch.status==='completed'?'AI 解读 · 需人工核实':'生成片段 · 尚未形成有效结论'}</small>}{batch.summary}</p>}{batch.error&&<p role="status">{batch.error}</p>}
   {batch.status==='failed'&&onRetry&&<button disabled={disabled||batch.attempts>=3} onClick={()=>onRetry(batch.id)}>{batch.attempts>=3?'已达 3 次尝试上限':'仅重试本批分析'}</button>}
  </article>)}</div>
 </details>;
}
