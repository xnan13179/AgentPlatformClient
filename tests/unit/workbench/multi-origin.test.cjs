const {test}=require('node:test');
const assert=require('node:assert/strict');

test('all-source overview merges three explicit origins, preserves shared assets and isolates individual investigations',async()=>{
  const {createOperations,projectGraph}=await import('../../../packages/domain/mission.mjs');
  const {investigationGraph}=await import('../../../packages/workbench/src/workspace/mission/model/graph/investigations.mjs');
  const {createGraphScene}=await import('../../../packages/workbench/src/workspace/mission/model/graph/scene.mjs');
  const {layoutSources}=await import('../../../packages/workbench/src/workspace/mission/model/graph/source-layout.mjs');
  const operations=createOperations('192.0.2.0/24'),value=operations.at(-1).investigation;
  const graph=projectGraph(operations,operations.length-1),before=JSON.stringify({graph,value});
  const overview=investigationGraph(graph.nodes,value);
  assert.equal(overview.cases.length,3);
  assert.equal(overview.events.length,26);
  assert.equal(new Set(overview.events.map(event=>event.attackColor)).size,3);
  assert.equal(overview.nodes.filter(node=>node.external&&node.type==='外部来源').length,3);
  assert.equal(new Set(overview.nodes.map(node=>node.id)).size,overview.nodes.length);
  assert.equal(overview.membership.get('auth').length,2);
  const placed=layoutSources(overview.nodes,value.incidents);
  assert.equal(placed.length,overview.nodes.length);
  for(let i=0;i<placed.length;i++)for(let j=i+1;j<placed.length;j++)assert.ok(Math.abs(placed[i].x-placed[j].x)>=200||Math.abs(placed[i].y-placed[j].y)>=150);
  for(const item of value.incidents) {
    const single=investigationGraph(graph.nodes,value,item.id);
    assert.deepEqual(single.events.map(event=>event.id),item.chain.map(event=>event.id));
    assert.equal(single.nodes.filter(node=>node.external&&node.type==='外部来源').length,1);
    assert.ok(single.events.every(event=>event.investigationId===item.id));
  }
  for(const view of ['2d','3d']) {
    const scene=createGraphScene(graph.nodes,graph.links,value,{caseId:'',chainOnly:false,view,yaw:-.25,query:'',group:'',page:0,pageSize:16});
    assert.equal(scene.routing.routes.length,26);
    assert.ok([...scene.positions.values()].every(point=>Number.isFinite(point.x)&&Number.isFinite(point.y)));
    assert.ok(scene.scene.length<=64);
  }
  const supply=value.incidents.find(item=>item.id==='CHAIN-supply');
  assert.ok(supply.chain.some(event=>event.targetNode==='auth'));
  assert.ok(supply.chain.some(event=>event.targetNode==='ci'));
  assert.equal(new Set(value.incidents.map(item=>item.origin.ip)).size,3);
  assert.equal(JSON.stringify({graph,value}),before);
});

test('legacy investigations without IDs remain selectable without rewriting stored data',async()=>{
  const {investigationGraph}=await import('../../../packages/workbench/src/workspace/mission/model/graph/investigations.mjs');
  const legacy={source:'旧记录',chain:[{id:'old-event',asset:'192.0.2.1'}]};
  const before=JSON.stringify(legacy);
  const graph=investigationGraph([{id:'a',ip:'192.0.2.1'}],legacy);
  assert.equal(graph.cases[0].id,'legacy-chain-0');
  assert.equal(graph.events[0].investigationId,graph.cases[0].id);
  assert.equal(JSON.stringify(legacy),before);
});
