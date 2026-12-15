const {test}=require('node:test');
const assert=require('node:assert/strict');
test('synthetic attack sequence retains source, tools, actions, time and correlated behavior evidence',async()=>{
 const {createOperations}=await import('../../fixtures/mission/index.mjs');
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
 const {graphView,PAGE_SIZE}=await import('../../../packages/workbench/src/workspace/mission/model/graph/view.mjs');
 const nodes=Array.from({length:5000},(_,i)=>({id:'n'+i,name:'资产'+i,ip:'10.'+Math.floor(i/250)+'.0.'+(i%250),type:'终端',services:[],x:0,y:0}));
 const links=nodes.slice(1).map(n=>({id:'l'+n.id,source:'n0',target:n.id,createdBy:'op-'+n.id}));const before=JSON.stringify({nodes,links});
 const overview=graphView(nodes,links,{focusIds:['n0','n2499']});assert.ok(overview.grouped);assert.ok(overview.nodes.length<=64);assert.ok(overview.nodes.every(n=>n.group));
 const bucket=overview.nodes.find(n=>n.group);const systems=graphView(nodes,links,{group:bucket.group});const leaf=systems.nodes.find(n=>n.group);const first=graphView(nodes,links,{group:leaf.group});const second=graphView(nodes,links,{group:leaf.group,page:1});assert.equal(first.nodes.length,PAGE_SIZE);assert.ok(first.pages>1);assert.ok(!first.nodes.some(n=>second.nodes.some(m=>m.id===n.id)));
 const narrow=graphView(nodes,links,{group:leaf.group,pageSize:8});assert.equal(narrow.nodes.length,8);assert.ok(narrow.pages>first.pages);
 const match=graphView(nodes,links,{query:'资产4321'});assert.equal(match.nodes.length,1);assert.equal(match.nodes[0].id,'n4321');
 const crowded=graphView(nodes,links,{focusIds:nodes.map(n=>n.id)});assert.ok(crowded.nodes.length<=64);
 assert.equal(JSON.stringify({nodes,links}),before);
});
test('2D layout and projected label separation avoid device collisions without mutating graph data',async()=>{
 const {layoutGraph,separateProjected,boundsOf}=await import('../../../packages/workbench/src/workspace/mission/model/graph/view.mjs');
 const nodes=Array.from({length:32},(_,i)=>({id:'n'+i,name:'资产'+i,type:'服务器',x:1,y:1}));const links=nodes.slice(1).map(n=>({source:'n0',target:n.id}));
 const placed=layoutGraph(nodes,links);for(let i=0;i<placed.length;i++)for(let j=i+1;j<placed.length;j++)assert.ok(Math.abs(placed[i].x-placed[j].x)>=200||Math.abs(placed[i].y-placed[j].y)>=120);
 const projected=separateProjected(nodes.map(n=>({id:n.id,x:0,y:0})));for(let i=0;i<projected.length;i++)for(let j=i+1;j<projected.length;j++)assert.ok(Math.abs(projected[i].x-projected[j].x)>=138||Math.abs(projected[i].y-projected[j].y)>=126);
 const b=boundsOf(projected,true);assert.ok(projected.every(p=>p.x>=b.x&&p.x<=b.x+b.width&&p.y>=b.y&&p.y<=b.y+b.height));assert.ok(nodes.every(n=>n.x===1&&n.y===1));
});
test('external graph nodes only appear with explicit investigation endpoints; legacy events are retained',async()=>{
 const {attackGraph}=await import('../../../packages/workbench/src/workspace/mission/model/graph/attack.mjs');const nodes=[{id:'a',ip:'192.0.2.1'}];
 assert.equal(attackGraph(nodes).nodes.length,1);const old={chain:[{id:'old',asset:'192.0.2.1'}]};const view=attackGraph(nodes,old);assert.equal(view.nodes.length,1);assert.equal(view.events[0].sourceNode,'a');assert.deepEqual(old,{chain:[{id:'old',asset:'192.0.2.1'}]});
});

test('attack routing separates local event rows and avoids nodes in both dimensions',async()=>{
 const {createOperations}=await import('../../fixtures/mission/index.mjs');
 const {attackRoutes}=await import('../../../packages/workbench/src/workspace/mission/model/graph/attack-routes.mjs');
 const events=createOperations('192.0.1.10').at(-1).investigation.chain;
 const before=JSON.stringify(events);
 const overlaps=(a,b)=>a.x<b.x+b.width && a.x+a.width>b.x && a.y<b.y+b.height && a.y+a.height>b.y;
 for(const spatial of [false,true]) {
  const positions=new Map([['attack-origin',{x:350,y:80}],['gateway',{x:350,y:350}],['attack-egress',{x:350,y:620}]]);
  const routing=attackRoutes(events,positions,spatial);
  assert.equal(routing.routes.length,6);assert.equal(routing.branches.length,1);
  assert.deepEqual(routing.routes.map(r=>r.event.id),events.map(e=>e.id));
  const locals=routing.routes.filter(r=>r.local);assert.equal(locals.length,4);
  assert.ok(locals.every(r=>!r.path.includes('C')),'local actions do not create nested loop curves');
  for(let i=0;i<routing.routes.length;i++) {
   const badge=routing.routes[i].badge;
   for(let j=i+1;j<routing.routes.length;j++)assert.ok(!overlaps(badge,routing.routes[j].badge));
   for(const p of positions.values())assert.ok(!overlaps(badge,{x:p.x-94,y:p.y-60,width:188,height:155}));
  }
  const filtered=attackRoutes(events,new Map([['gateway',{x:350,y:350}]]),spatial);
  assert.equal(filtered.routes.length,4);assert.ok(filtered.routes.every(r=>r.local));
 }
 assert.equal(JSON.stringify(events),before);
});

test('expanded inventory supplies independent attacks, branching evidence and distinct honey records',async()=>{
 const {createOperations,projectGraph}=await import('../../fixtures/mission/index.mjs');
 const {attackGraph}=await import('../../../packages/workbench/src/workspace/mission/model/graph/attack.mjs');
 const ops=createOperations('192.0.2.0/24'),before=JSON.stringify(ops),graph=projectGraph(ops,ops.length-1);
 assert.equal(graph.nodes.length,36);assert.equal(graph.links.length,35);
 const result=ops.at(-1).investigation;assert.equal(result.incidents.length,3);
 assert.equal(result.incidents.flatMap(item=>item.chain).length,26);
 const ids=new Set();
 for(const item of result.incidents) {
  const projected=attackGraph(graph.nodes,item);assert.equal(projected.events.length,item.chain.length);
  assert.ok(item.chain.every((event,index)=>event.evidence&&event.action&&(!index||event.offsetSeconds>item.chain[index-1].offsetSeconds)));
  for(const event of item.chain){assert.ok(!ids.has(event.id));ids.add(event.id);assert.ok(item.tools.some(tool=>tool.id===event.toolId));}
 }
 const {layoutAttack}=await import('../../../packages/workbench/src/workspace/mission/model/graph/view.mjs');
 const lateral=result.incidents[1];
 const projected=attackGraph(graph.nodes,lateral),focused=layoutAttack(projected.nodes.filter(node=>projected.chainIds.includes(node.id)),lateral.chain);
 assert.equal(focused.length,9);assert.equal(focused[0].id,lateral.origin.id);assert.equal(focused.at(-1).id,lateral.destination.id);
 assert.notEqual(lateral.origin.ip,result.incidents[0].origin.ip);
 assert.equal(lateral.chain.filter(event=>event.targetNode===lateral.destination.id).length,2);
 const honey=ops.flatMap(op=>op.deployment?[op.deployment]:[]);assert.equal(honey.length,2);
 assert.ok(lateral.chain.some(event=>event.action.includes(honey[1].file)&&event.targetNode===honey[1].nodeId));
 const first=ops.find(op=>op.investigation).investigation;
 assert.ok(first.incidents.every(item=>item.attribution===null&&item.family===null),'future attribution is absent in historical snapshots');
 assert.equal(JSON.stringify(ops),before);
 const host=createOperations('192.0.1.10');assert.equal(projectGraph(host,host.length-1).nodes.length,1);
 assert.equal(host.at(-1).investigation.incidents,undefined,'single-host scope does not invent remote internal hosts');
});
