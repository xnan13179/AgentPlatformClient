// Evidence interpretation only. No UI, storage, network calls or host operations.
const mac=value=>String(value||'').toLowerCase().replace(/[-:.]/g,'');
const validMAC=value=>/^[0-9a-f]{12}$/.test(mac(value))&&mac(value)!=='000000000000'&&!(parseInt(mac(value).slice(0,2),16)&1);
const ipv4=value=>typeof value==='string'&&/^\d{1,3}(\.\d{1,3}){3}$/.test(value)&&value.split('.').every(x=>+x<=255);
const text=value=>String(value??'').slice(0,300);
const vlan=value=>value===undefined||value===null?null:value;
const validVLAN=value=>vlan(value)===null||Number.isInteger(value)&&value>=1&&value<=4094;
const WINDOW=5*60*1000;

export function inferForwarding(raw,nodes){
 const warnings=[],relations=[],byId=new Map(nodes.map(n=>[n.id,n]));
 const unique=(key,value)=>{const matches=nodes.filter(n=>n[key]===value);return matches.length===1?matches[0]:null};
 const device=value=>byId.get(value)||unique('ip',value);
 const time=row=>Date.parse(row.observedAt||raw.collectedAt||'');
 const near=(a,b)=>Number.isFinite(time(a))&&Number.isFinite(time(b))&&Math.abs(time(a)-time(b))<=WINDOW;
 const ref=(r,fallback)=>text(r.evidenceId||fallback);
 const evidence=(r,kind,fallback,detail)=>({source:kind+(r.collector?' / '+text(r.collector):''),ref:ref(r,fallback),time:text(r.observedAt||raw.collectedAt||'时间未提供'),detail});
 const arps=[];
 for(const [i,row] of (raw.arp||[]).entries()){
  if(!row||!ipv4(row.ip)||!validMAC(row.mac)||!validVLAN(row.vlan)){warnings.push(`arp[${i}] 格式无效，未参与推导`);continue}
  const observer=device(row.observer);
  if(!observer){warnings.push(`${ref(row,`arp[${i}]`)} 缺少可唯一识别的观察设备；补充 observer 对应资产`);continue}
  arps.push({...row,observer:observer.id,mac:mac(row.mac),vlan:vlan(row.vlan),index:i});
 }
 if(arps.length&&!(raw.fdb||[]).length)warnings.push('已保存 ARP 地址映射；需要交换机 FDB 或 LLDP/CDP 证据才能推导连接，ARP 单独不连线');
 const groups=new Map();
 for(const [i,row] of (raw.fdb||[]).entries()){
  if(!row||!String(row.port||'').trim()||!validMAC(row.mac)||!validVLAN(row.vlan)){warnings.push(`fdb[${i}] 格式无效，未参与推导`);continue}
  const sw=device(row.switch),id=ref(row,`fdb[${i}]`);
  if(!sw||!['switch','router'].includes(sw.type)){warnings.push(`${id} 缺少交换机/路由器资产或设备类型；补充 ${text(row.switch)}`);continue}
  if(!Number.isFinite(time(row))){warnings.push(`${id} 缺少有效观测时间，无法核对地址关联`);continue}
  const key=JSON.stringify([sw.id,vlan(row.vlan),mac(row.mac)]);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push({...row,switch:sw.id,mac:mac(row.mac),vlan:vlan(row.vlan),index:i});
 }
 const latest=[];
 for(const rows of groups.values()){
  const newest=Math.max(...rows.map(time)),current=rows.filter(r=>time(r)===newest);
  if(new Set(current.map(r=>r.port)).size>1){warnings.push(`${ref(current[0],'FDB')} 同时在多个端口学到相同 MAC，可能迁移或数据冲突；核对端口后再连线`);continue}
  latest.push(...current);
 }
 for(const row of latest){
  const id=ref(row,`fdb[${row.index}]`),sw=byId.get(row.switch);
  const matching=arps.filter(a=>a.observer===sw.id&&a.vlan===row.vlan&&a.mac===row.mac&&near(a,row));
  const ips=new Set(matching.map(a=>a.ip)),direct=nodes.filter(n=>n.mac===row.mac);
  if(direct.length>1||ips.size>1){warnings.push(`${id} MAC 对应多个资产或 IP，不能唯一关联；请核对地址身份`);continue}
  let host=direct[0]||null;
  const mapped=ips.size===1?unique('ip',[...ips][0]):null;
  const conflict=matching.some(a=>arps.some(other=>other.observer===a.observer&&other.vlan===a.vlan&&other.ip===a.ip&&other.mac!==a.mac&&near(other,row)));
  if(conflict||mapped?.mac&&mapped.mac!==row.mac||host&&ips.size&&(!mapped||mapped.id!==host.id)){
   warnings.push(`${id} ARP 与资产 MAC/IP 对应关系冲突，已停止关联；请补充同一时段的地址记录`);continue;
  }
  if(!host)host=mapped;
  if(!host){warnings.push(`${id} 未匹配目标资产；补充 MAC 或同观察设备、同 VLAN、相差不超过 5 分钟的 ARP 与目标 IP 资产`);continue}
  if(host.id===sw.id)continue;
  const proof=[];
  if(direct.length){
   const asset=raw.assets.find(a=>a.id===host.id),record=asset?.macEvidence||{observedAt:raw.collectedAt};
   if(!near(record,row)){warnings.push(`${id} 资产 MAC 记录与 FDB 时间不匹配；补充同一时段的资产记录`);continue}
   proof.push(evidence(record,'资产 MAC',`asset/${host.id}`,`${host.id} 的资产记录包含 MAC ${row.mac}；身份仍需结合设备信息核对。`));
  }else for(const a of matching)proof.push(evidence(a,'ARP',`arp[${a.index}]`,`${a.observer} 记录 ${a.ip} → ${a.mac}${a.vlan===null?' · VLAN 未提供':' · VLAN '+a.vlan}；仅为地址映射。`));
  const count=new Set(latest.filter(r=>r.switch===sw.id&&r.port===row.port&&r.vlan===row.vlan).map(r=>r.mac)).size;
  const detail=`${sw.id}:${text(row.port)} 学到 ${row.mac}${row.vlan===null?' · VLAN 未提供':' · VLAN '+row.vlan}；${count>1?`此端口记录 ${count} 个 MAC，可能经过下游设备`:'可能为直接接入或下游可达'}。仅推测可达，不确认物理直连。`;
  relations.push({source:sw,target:host,evidence:[evidence(row,'FDB',`fdb[${row.index}]`,detail),...proof]});
 }
 return {relations,warnings};
}
