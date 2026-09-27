import network from './network.mjs';

// IDs/time are provided by the caller, keeping this use case deterministic.
export function makeEvidenceBatch(input,{batchId,recordId}){
 const value=key=>String(input[key]??'').trim();
 const source=value('source'),observedAt=value('observedAt');
 if(!source||source.includes('请填写'))throw Error('请提供实际记录来源，例如交换机导出文件或检查人。');
 if(!Number.isFinite(Date.parse(observedAt))||!/(Z|[+-]\d\d:\d\d)$/.test(observedAt))throw Error('请填写带时区的实际观测时间。');
 const body={batchId,source,observedAt,assets:[],links:[]};
 if(input.kind==='asset'){
  if(!value('ip'))throw Error('请选择本任务范围内的 IP。');
  const asset={id:value('assetId')||'ip-'+value('ip'),ip:value('ip')};
  for(const key of ['name','type','mac','os'])if(value(key))asset[key]=value(key);
  body.assets.push(asset);return body;
 }
 if(!value('observer'))throw Error('请选择记录来自哪台已保存的设备；缺少设备时先补充资产信息。');
 const record={id:recordId};
 if(['arp','fdb'].includes(input.kind)){
  if(!value('mac'))throw Error('请填写记录中的 MAC。');
  record.mac=value('mac');
  if(value('vlan')){record.vlan=Number(value('vlan'));if(!Number.isInteger(record.vlan)||record.vlan<1||record.vlan>4094)throw Error('VLAN 需要填写 1–4094 的整数，未知时留空。')}
  if(input.kind==='arp'){if(!value('ip'))throw Error('请选择 ARP 记录中的 IP。');Object.assign(record,{observer:value('observer'),ip:value('ip')})}
  else {if(!value('localPort'))throw Error('请填写 FDB 记录的交换机端口。');Object.assign(record,{switch:value('observer'),port:value('localPort')})}
  body[input.kind]=[record];return body;
 }
 if(!['neighbor','flow'].includes(input.kind))throw Error('未知证据类型。');
 if(!value('target')||value('observer')===value('target'))throw Error('请选择不同的目标设备。');
 Object.assign(record,{source:value('observer'),target:value('target'),kind:input.kind,protocol:value('protocol')||(input.kind==='neighbor'?'LLDP':'TCP')});
 if(input.kind==='neighbor'){
  if(!value('localPort'))throw Error('邻居记录需要本地端口。');
  record.localPort=value('localPort');if(value('remotePort'))record.remotePort=value('remotePort');
 }else if(value('port')){record.port=Number(value('port'));if(!Number.isInteger(record.port)||record.port<1||record.port>65535)throw Error('目标端口无效。')}
 body.links.push(record);return body;
}

export function reviewEvidence(raw){
 const graph=network.infer(raw||{version:1,assets:[]}),counts={neighbor:(raw?.neighbors||[]).length,arp:(raw?.arp||[]).length,fdb:(raw?.fdb||[]).length,flow:(raw?.flows||[]).length,route:(raw?.routes||[]).length};
 const hints=[];
 if(counts.route)hints.push('已保存路由配置；下一跳需要单独验证，路由记录不生成物理连线。');
 if(!graph.nodes.length)hints.push('先补充任务范围内的资产信息；连接记录会保留并等待端点。');
 if(!counts.neighbor)hints.push('尚无 LLDP/CDP 邻居记录；需要确认直接邻居时补充设备邻居表。');
 if(counts.fdb&&!counts.arp)hints.push('FDB 可结合资产 MAC；资产未记录 MAC 时，补充同观察设备、同 VLAN、同一时段的 ARP。');
 if(!counts.fdb&&counts.arp)hints.push('ARP 已保存为地址映射；补充交换机 FDB 后再推导可达关系。');
 if(graph.isolated.length)hints.push(`${graph.isolated.length} 台资产尚无关联证据，可以逐步补充，已保存资产仍可查看。`);
 return {graph,counts,hints};
}
