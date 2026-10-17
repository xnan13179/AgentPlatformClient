const test=require('node:test');const assert=require('node:assert/strict');
test('preflight rejects unmanaged targets, collisions and mismatched IP',async()=>{const {default:d}=await import('../../../packages/workbench/src/lib/domain.mjs');const n={id:'n',managed:true,type:'server',ip:'10.1.1.2',ports:[22]};const plan={id:'p',host:'n',template:'ssh',ip:n.ip,port:2222,image:'demo/ssh:1',level:'低交互'};assert.equal(d.validateDraft(plan,n,[]),null);assert.match(d.validateDraft({...plan,port:22},n,[]),/占用/);assert.match(d.validateDraft(plan,{...n,managed:false},[]),/不可部署/);assert.match(d.validateDraft({...plan,ip:'10.1.1.3'},n,[]),/监听 IP/);assert.match(d.validateDraft(plan,n,[{id:'other',host:'n',port:2222,status:'deploying'}]),/已有/);assert.match(d.validateDraft({...plan,image:'x; bash'},n,[]),/镜像/);assert.match(d.validateDraft({...plan,port:1.5},n,[]),/整数/);});
test('all six template types can be previewed with valid parameters',async()=>{const {default:d}=await import('../../../packages/workbench/src/lib/domain.mjs');const n={id:'n',managed:true,type:'pc',ip:'10.1.1.2',ports:[]};for(const t of d.templates)assert.equal(d.validateDraft({id:'p',host:'n',template:t.id,ip:n.ip,port:t.port,image:t.image||'local/custom:1',level:'低交互'},n,[]),null);});
test('inference does not invent subnet links and handles cycles',async()=>{const {default:c}=await import('../../../packages/workbench/src/lib/network-core.mjs');const raw={version:1,assets:[{id:'a',ip:'10.0.0.1',subnet:'10.0.0.0/24',type:'switch'},{id:'b',ip:'10.0.0.2',subnet:'10.0.0.0/24'},{id:'c',ip:'10.0.0.3',subnet:'10.0.0.0/24'}]};assert.equal(c.infer(raw).edges.length,0);const s=c.infer({...raw,flows:[{source:'a',target:'b'},{source:'b',target:'c'},{source:'c',target:'a'}]});for(const mode of ['subnet','hierarchy']){const g=c.layout(s.nodes,s.edges,mode);assert.equal(Object.keys(g.positions).length,3);assert.ok(Object.values(g.positions).every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));}assert.throws(()=>c.infer({...raw,assets:[raw.assets[0],raw.assets[0]]}),/唯一/);});

test('draft allocation shares preflight rules and never mutates input assets',async()=>{
 const {createDraft,default:d}=await import('../../../packages/domain/deployment/index.mjs');
 const n=Object.freeze({id:'host',managed:true,type:'server',ip:'10.1.1.2',ports:Object.freeze([22,2222])});
 const instances=[{id:'active',host:n.id,port:2223,status:'running'},{id:'failed',host:n.id,port:2224,status:'failed'}];
 const draft=createDraft(n,'ssh',instances,{id:'draft',createdAt:'fixed'});
 assert.equal(draft.port,2224);assert.equal(d.validateDraft(draft,n,instances),null);
 assert.match(d.validateDraft({...draft,host:'different'},n,instances),/不匹配/);
 assert.throws(()=>createDraft(n,'unknown',[],{id:'d',createdAt:'fixed'}),/模板/);
 assert.throws(()=>createDraft({...n,managed:false},'ssh',[],{id:'d',createdAt:'fixed'}),/不可部署/);
 assert.equal(instances.length,2);assert.deepEqual(n.ports,[22,2222]);
});

test('incremental topology waits for endpoints and keeps evidence identity as data grows',async()=>{
 const {default:c}=await import('../../../packages/domain/network/index.mjs');
 const a={id:'a',ip:'192.0.2.1'},b={id:'b',ip:'192.0.2.2'},d={id:'d',ip:'192.0.2.3'};
 const link={local:'a',remote:'b',localPort:'Gi1',protocol:'LLDP',evidenceId:'batch/record',collector:'fixture'};
 assert.equal(c.infer({version:1,assets:[a],neighbors:[link]}).edges.length,0);
 const before=c.infer({version:1,assets:[a,b],neighbors:[link]});
 const after=c.infer({version:1,assets:[a,b,d],neighbors:[{local:'d',remote:'a',localPort:'Gi2',protocol:'LLDP'},link]});
 assert.equal(after.edges.find(e=>e.source==='a'&&e.target==='b').id,before.edges[0].id);
 assert.equal(before.edges[0].evidence[0].ref,'batch/record');
 assert.match(before.edges[0].evidence[0].source,/fixture/);
});
