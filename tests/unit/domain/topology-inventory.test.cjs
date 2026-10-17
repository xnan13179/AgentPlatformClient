const {test}=require('node:test');
const assert=require('node:assert/strict');
test('inventory summary preserves missing information and never guesses connections from subnet',async()=>{
 const {inventorySummary}=await import('../../../packages/workbench/src/features/topology/model/inventory-summary.mjs');
 const nodes=[{id:'a',name:'A',ip:'192.0.2.1',type:'unknown',os:'未知',ports:[]},{id:'b',name:'B',ip:'192.0.2.2',type:'server',os:'Windows',ports:[443]}];
 const before=JSON.stringify(nodes);
 const rows=inventorySummary({nodes,edges:[]});
 assert.equal(rows[0].missingType,true);assert.equal(rows[0].missingOS,true);assert.equal(rows[0].portsRecorded,false);
 assert.ok(rows.every(r=>r.relationshipUnknown));assert.equal(JSON.stringify(nodes),before);
 const linked=inventorySummary({nodes,edges:[{source:'a',target:'b'}]});assert.ok(linked.every(r=>!r.relationshipUnknown));
 assert.deepEqual(inventorySummary({nodes:[],edges:[]}),[]);
});
