const {test}=require('node:test');
const assert=require('node:assert/strict');

test('storage adapter preserves corrupt records and refuses automatic overwrite after recovery failure',async()=>{
  const {restoreMissions,saveMissions,MISSION_STORAGE_KEY}=await import('../../../packages/workbench/src/platform/storage/mission-storage.mjs');
  let raw='{broken-record',writes=0;
  const storage={getItem:key=>{assert.equal(key,MISSION_STORAGE_KEY);return raw;},setItem:(_,value)=>{writes++;raw=value;}};
  const restored=restoreMissions(storage,()=> 'fresh-id');
  assert.match(restored.error,/原数据已保留/);
  assert.equal(raw,'{broken-record');
  assert.equal(saveMissions(storage,restored.sessions,restored.error),restored.error);
  assert.equal(writes,0);
});

test('storage recovery pauses running sessions without changing operations or conversation records',async()=>{
  const {restoreMissions,saveMissions}=await import('../../../packages/workbench/src/platform/storage/mission-storage.mjs');
  const session={id:'old',status:'running',runAll:true,completed:1,operations:[{id:'op-1',change:{}}],messages:[{id:'m',role:'user',text:'keep'}]};
  const original=JSON.stringify([session]);
  const restored=restoreMissions({getItem:()=>original},()=> 'unused');
  assert.equal(restored.error,'');
  assert.equal(restored.sessions[0].status,'paused');
  assert.equal(restored.sessions[0].runAll,false);
  assert.deepEqual(restored.sessions[0].operations,session.operations);
  assert.deepEqual(restored.sessions[0].messages,session.messages);
  assert.match(saveMissions({setItem:()=>{throw Error('full');}},restored.sessions),/尚未保存/);
});
