const {test}=require('node:test');
const assert=require('node:assert/strict');
const at='2026-09-26T10:00:00Z',mac='00:11:22:33:44:55';
const fixture=()=>({version:1,collectedAt:at,assets:[{id:'sw',ip:'192.0.2.1',type:'switch'},{id:'h',ip:'192.0.2.2'}],
 arp:[{observer:'sw',ip:'192.0.2.2',mac,vlan:10,observedAt:at,evidenceId:'batch/a',collector:'switch-export'}],
 fdb:[{switch:'sw',port:'Gi1',mac,vlan:10,observedAt:at,evidenceId:'batch/f',collector:'switch-export'}]});
const infer=async raw=>(await import('../../../packages/domain/network/index.mjs')).default.infer(raw);
test('ARP alone never creates edges; adding FDB uses both referenced records',async()=>{
 const raw=fixture(),arp=await infer({...raw,fdb:[]});assert.equal(arp.edges.length,0);assert.match(arp.warnings.join(' '),/ARP 单独不连线/);
 const result=await infer(raw);assert.equal(result.edges.length,1);assert.equal(result.edges[0].kind,'inferred');
 assert.deepEqual(result.edges[0].evidence.map(e=>e.ref),['batch/f','batch/a']);assert.match(result.edges[0].evidence[0].detail,/非|不确认物理/);
 const neighbor={local:'sw',remote:'h',protocol:'LLDP',localPort:'Gi1',evidenceId:'batch/lldp'};
 const upgraded=await infer({...raw,neighbors:[neighbor]});assert.equal(upgraded.edges.length,1);assert.equal(upgraded.edges[0].kind,'physical');assert.equal(upgraded.edges[0].evidence.length,3);
});
test('unresolved endpoints retain evidence and later asset arrival resolves the same relation',async()=>{
 const raw=fixture();assert.equal((await infer({...raw,assets:[]})).edges.length,0);
 assert.equal((await infer({...raw,assets:[raw.assets[0]]})).edges.length,0);
 const first=await infer(raw),later=await infer({...raw,assets:[...raw.assets,{id:'extra',ip:'192.0.2.3'}]});
 assert.equal(first.edges[0].id,later.edges[0].id);
});
test('VLAN, observer, freshness and address conflicts prevent ambiguous joins',async()=>{
 const raw=fixture();
 for(const arp of [
  [{...raw.arp[0],vlan:20}], [{...raw.arp[0],observer:'h'}], [{...raw.arp[0],observedAt:'2026-09-26T09:00:00Z'}],
  [...raw.arp,{...raw.arp[0],ip:'192.0.2.3'}], [...raw.arp,{...raw.arp[0],mac:'00:11:22:33:44:66'}]
 ]){const value=await infer({...raw,arp});assert.equal(value.edges.length,0);assert.ok(value.warnings.length)}
 const duplicate=await infer({...raw,assets:[...raw.assets,{id:'h2',ip:'192.0.2.2'}]});assert.equal(duplicate.edges.length,0);
 const changedMAC=await infer({...raw,assets:[raw.assets[0],{...raw.assets[1],mac:'00:11:22:33:44:66'}]});assert.equal(changedMAC.edges.length,0);assert.match(changedMAC.warnings.join(' '),/冲突/);
});
test('latest FDB port wins, equal-time conflicting ports remain unresolved and old evidence stays intact',async()=>{
 const raw=fixture(),old={...raw.fdb[0],port:'Gi0',observedAt:'2026-09-26T09:59:00Z',evidenceId:'old'};
 const rows=[old,...raw.fdb],resolved=await infer({...raw,fdb:rows});assert.equal(resolved.edges.length,1);assert.equal(rows.length,2);assert.equal(resolved.edges[0].evidence[0].ref,'batch/f');
 const conflicting=await infer({...raw,fdb:[...raw.fdb,{...raw.fdb[0],port:'Gi2'}]});assert.equal(conflicting.edges.length,0);assert.match(conflicting.warnings.join(' '),/多个端口/);
});
test('multiple MACs on one port remain reachability hints and explicit MAC evidence is preserved',async()=>{
 const raw=fixture();raw.assets[1].mac=mac;raw.assets[1].macEvidence={evidenceId:'batch/asset/h',observedAt:at,collector:'inventory'};
 const result=await infer({...raw,fdb:[...raw.fdb,{...raw.fdb[0],mac:'00:11:22:33:44:77',evidenceId:'another'}]});
 assert.equal(result.edges[0].kind,'inferred');assert.match(result.edges[0].evidence[0].detail,/下游设备/);assert.equal(result.edges[0].evidence[1].ref,'batch/asset/h');
 raw.assets[1].macEvidence.observedAt='2026-09-25T10:00:00Z';assert.equal((await infer(raw)).edges.length,0);
});
test('manual evidence use case emits bounded input without managed authority or UI dependencies',async()=>{
 const {makeEvidenceBatch,reviewEvidence}=await import('../../../packages/domain/network/evidence-review.mjs');
 const base={source:'operator export',observedAt:at,observer:'sw',mac,ip:'192.0.2.2',vlan:'10'},ids={batchId:'batch-id',recordId:'record-id'};
 const arp=makeEvidenceBatch({...base,kind:'arp'},ids);assert.equal(arp.arp[0].observer,'sw');assert.equal(arp.arp[0].vlan,10);
 assert.throws(()=>makeEvidenceBatch({...base,kind:'fdb'},ids),/端口/);
 assert.throws(()=>makeEvidenceBatch({...base,kind:'arp',source:''},ids),/来源/);
 const asset=makeEvidenceBatch({...base,kind:'asset',managed:true},ids);assert.ok(!('managed' in asset.assets[0]));
 assert.ok(reviewEvidence({...fixture(),fdb:[]}).hints.some(h=>h.includes('FDB')));
});

test('route evidence remains visible without inventing physical edges or deployment authority',async()=>{
 const {reviewEvidence}=await import('../../../packages/domain/network/evidence-review.mjs');
 const raw={version:1,assets:[{id:'pc',ip:'192.0.2.10'},{id:'gateway',ip:'192.0.2.1'}],routes:[{id:'route-1',observer:'pc',destination:'0.0.0.0/0',nextHop:'192.0.2.1',interface:'7',metric:25}]};
 const view=reviewEvidence(raw);assert.equal(view.counts.route,1);assert.equal(view.graph.edges.length,0);assert.ok(view.graph.nodes.every(n=>!n.managed));assert.ok(view.hints.some(h=>h.includes('路由')));
});
