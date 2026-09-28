import {useState} from 'react';
import type {ServerRun} from '../../../../contracts/src/server-run';
import {makeEvidenceBatch} from '../../../../domain/evidence-review.mjs';

const localTime=()=>{const now=new Date();return new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,16)};
export default function EvidenceDraft({run,disabled,onPreview}:{run:ServerRun;disabled:boolean;onPreview:(body:unknown)=>Promise<void>}){
 const [draft,setDraft]=useState<Record<string,string>>({kind:'asset',source:'',observedAt:localTime(),ip:run.plan.scope[0]||'',observer:'',target:'',protocol:'LLDP'}),[error,setError]=useState('');
 const set=(key:string,value:string)=>setDraft(d=>({...d,[key]:value}));
 const assets=run.topology?.raw.assets||[],kind=draft.kind;
 const field=(key:string,label:string,placeholder='',type='text')=><label>{label}<input aria-label={'补充'+label} value={draft[key]||''} type={type} placeholder={placeholder} disabled={disabled} onChange={e=>set(key,e.target.value)}/></label>;
 const selectAsset=(key:string,label:string)=><label>{label}<select aria-label={'补充'+label} value={draft[key]||''} disabled={disabled} onChange={e=>set(key,e.target.value)}><option value="">选择已保存资产</option>{assets.filter(a=>key!=='observer'||kind!=='fdb'||['switch','router'].includes(String(a.type))).map(a=><option key={a.id} value={a.id}>{String(a.name||a.id)} · {a.ip}</option>)}</select></label>;
 async function preview(){try{setError('');const observedAt=new Date(draft.observedAt);if(!Number.isFinite(observedAt.getTime()))throw Error('请填写实际观测时间。');const matching=assets.filter(a=>a.ip===draft.ip);if(kind==='asset'&&matching.length>1)throw Error('该 IP 对应多个资产，请用 JSON 文件明确指定资产 ID。');await onPreview(makeEvidenceBatch({...draft,assetId:matching[0]?.id,observedAt:observedAt.toISOString()},{batchId:crypto.randomUUID(),recordId:crypto.randomUUID()}))}catch(e){setError((e as Error).message)}}
 return <details className="evidence-draft"><summary>手动补充资产 / 连接证据</summary><p>填写你已经取得的记录，先查看入图预览再保存。来源和时间会随证据保留。</p>
 <div className="evidence-form-grid"><label>记录类型<select aria-label="补充记录类型" disabled={disabled} value={kind} onChange={e=>{set('kind',e.target.value);set('protocol',e.target.value==='flow'?'TCP':'LLDP')}}><option value="asset">资产信息</option><option value="neighbor">LLDP / CDP 邻居</option><option value="arp">ARP 地址映射</option><option value="fdb">FDB 转发表</option><option value="flow">通信记录</option></select></label>
 {field('source','记录来源','例如：交换机导出文件 / 检查人')}{field('observedAt','观测时间','','datetime-local')}
 {['asset','arp'].includes(kind)&&<label>目标 IP<select aria-label="补充目标IP" value={draft.ip} disabled={disabled} onChange={e=>set('ip',e.target.value)}>{run.plan.scope.map(ip=><option key={ip} value={ip}>{ip}</option>)}</select></label>}
 {kind==='asset'?<>{field('name','资产名称')}<label>设备类型<select aria-label="补充设备类型" value={draft.type||''} disabled={disabled} onChange={e=>set('type',e.target.value)}><option value="">不修改 / 未知</option>{[['pc','终端'],['server','服务器'],['switch','交换机'],['router','路由器'],['iot','IoT']].map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>{field('mac','MAC地址','可选')}{field('os','操作系统','可选')}</>:selectAsset('observer',kind==='fdb'?'交换设备':'观察设备')}
 {['neighbor','flow'].includes(kind)&&<>{selectAsset('target','目标设备')}{kind==='neighbor'?<label>协议<select aria-label="补充协议" disabled={disabled} value={draft.protocol} onChange={e=>set('protocol',e.target.value)}><option>LLDP</option><option>CDP</option></select></label>:field('protocol','协议','TCP / UDP')}</>}
 {['arp','fdb'].includes(kind)&&<>{field('mac','MAC地址','00:11:22:33:44:55')}{field('vlan','VLAN','未知留空','number')}</>}
 {['neighbor','fdb'].includes(kind)&&field('localPort','本地端口','例如 Gi1/0/1')}{kind==='neighbor'&&field('remotePort','对端端口','可选')}{kind==='flow'&&field('port','目标端口','可选','number')}
 </div>{kind==='fdb'&&<p>这里只列出已记录为交换机或路由器的资产；缺少时先补充资产信息。</p>}
 {error&&<p role="status">{error}</p>}<button disabled={disabled} onClick={()=>void preview()}>预览补充记录</button></details>;
}
