const {test}=require('node:test');
const assert=require('node:assert/strict');
test('synthetic attack sequence retains source, tools, actions, time and correlated behavior evidence',async()=>{
 const {createOperations}=await import('../packages/domain/mission.mjs');
 const ops=createOperations('192.0.2.0/24');const value=ops.at(-1).investigation;
 assert.equal(value.origin.ip,'203.0.113.42');assert.equal(value.destination.ip,'198.51.100.27');
 assert.deepEqual(value.chain.map(e=>e.sequence),[1,2,3,4,5,6]);
 assert.ok(value.chain.every((e,i)=>e.action&&e.sourceAddress&&e.destinationAddress&&(!i||e.offsetSeconds>value.chain[i-1].offsetSeconds)));
 assert.ok(value.chain.every(e=>value.tools.some(t=>t.id===e.toolId&&t.evidence)));
 assert.deepEqual(value.behaviors.flatMap(b=>b.eventIds),value.chain.map(e=>e.id));
 assert.equal(value.chain[0].sourceNode,value.origin.id);assert.equal(value.chain.at(-1).targetNode,value.destination.id);
 const deployment=ops.find(o=>o.deployment).deployment;assert.equal(deployment.verified,false);assert.ok(deployment.path&&deployment.sensors.length&&deployment.source.includes('合成'));
 const trigger=value.chain.find(e=>e.title==='诱饵文件读取');assert.equal(trigger.targetNode,deployment.nodeId);assert.ok(trigger.action.includes(deployment.file));
});
test('large graph projection is bounded, paged, searchable and preserves source identities',async()=>{
 const {graphView,PAGE_SIZE}=await import('../packages/workbench/src/workspace/mission/model/graph/view.mjs');
 const nodes=Array.from({length:5000},(_,i)=>({id:'n'+i,name:'资产'+i,ip:'10.'+Math.floor(i/250)+'.0.'+(i%250),type:'终端',services:[],x:0,y:0}));
 const links=nodes.slice(1).map(n=>({id:'l'+n.id,source:'n0',target:n.id,createdBy:'op-'+n.id}));const before=JSON.stringify({nodes,links});
 const overview=graphView(nodes,links,{focusIds:['n0','n2499']});assert.ok(overview.grouped);assert.ok(overview.nodes.length<=64);assert.ok(overview.nodes.some(n=>n.id==='n2499'));
 const bucket=overview.nodes.find(n=>n.group);const first=graphView(nodes,links,{group:bucket.group});const second=graphView(nodes,links,{group:bucket.group,page:1});assert.equal(first.nodes.length,PAGE_SIZE);assert.ok(first.pages>1);assert.ok(!first.nodes.some(n=>second.nodes.some(m=>m.id===n.id)));
 const narrow=graphView(nodes,links,{group:bucket.group,pageSize:8});assert.equal(narrow.nodes.length,8);assert.ok(narrow.pages>first.pages);
 const match=graphView(nodes,links,{query:'资产4321'});assert.equal(match.nodes.length,1);assert.equal(match.nodes[0].id,'n4321');
 const crowded=graphView(nodes,links,{focusIds:nodes.map(n=>n.id)});assert.ok(crowded.nodes.length<=64);
 assert.equal(JSON.stringify({nodes,links}),before);
});
test('2D layout and projected label separation avoid device collisions without mutating graph data',async()=>{
 const {layoutGraph,separateProjected,boundsOf}=await import('../packages/workbench/src/workspace/mission/model/graph/view.mjs');
 const nodes=Array.from({length:32},(_,i)=>({id:'n'+i,name:'资产'+i,type:'服务器',x:1,y:1}));const links=nodes.slice(1).map(n=>({source:'n0',target:n.id}));
 const placed=layoutGraph(nodes,links);for(let i=0;i<placed.length;i++)for(let j=i+1;j<placed.length;j++)assert.ok(Math.abs(placed[i].x-placed[j].x)>=200||Math.abs(placed[i].y-placed[j].y)>=120);
 const projected=separateProjected(nodes.map(n=>({id:n.id,x:0,y:0})));for(let i=0;i<projected.length;i++)for(let j=i+1;j<projected.length;j++)assert.ok(Math.abs(projected[i].x-projected[j].x)>=138||Math.abs(projected[i].y-projected[j].y)>=126);
 const b=boundsOf(projected,true);assert.ok(projected.every(p=>p.x>=b.x&&p.x<=b.x+b.width&&p.y>=b.y&&p.y<=b.y+b.height));assert.ok(nodes.every(n=>n.x===1&&n.y===1));
});
test('external graph nodes only appear with explicit investigation endpoints; legacy events are retained',async()=>{
 const {attackGraph}=await import('../packages/workbench/src/workspace/mission/model/graph/attack.mjs');const nodes=[{id:'a',ip:'192.0.2.1'}];
 assert.equal(attackGraph(nodes).nodes.length,1);const old={chain:[{id:'old',asset:'192.0.2.1'}]};const view=attackGraph(nodes,old);assert.equal(view.nodes.length,1);assert.equal(view.events[0].sourceNode,'a');assert.deepEqual(old,{chain:[{id:'old',asset:'192.0.2.1'}]});
});
