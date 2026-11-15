const {test}=require('node:test');
const assert=require('node:assert/strict');

test('explicit synthetic history is removed from visible tasks only after backup, preserving real Agent records',async()=>{
  const {restoreMissions,MISSION_STORAGE_KEY,SYNTHETIC_ARCHIVE_KEY}=await import('../../../packages/workbench/src/platform/storage/mission-storage.mjs');
  const demo={id:'demo',status:'completed',completed:1,operations:[{source:'本地模拟',evidence:'SIM-1',change:{}}],messages:[]};
  const real={id:'real',remote:{runId:'real-run'},status:'completed',completed:1,operations:[{source:'本机 Agent',change:{}}],messages:[{role:'user',text:'模拟这个场景'}]};
  const data=new Map([[MISSION_STORAGE_KEY,JSON.stringify([demo,real])]]);
  const storage={getItem:key=>data.get(key)||null,setItem:(key,value)=>data.set(key,value)};
  const result=restoreMissions(storage,()=> 'new');
  assert.equal(result.error,'');
  assert.deepEqual(result.sessions.map(session=>session.id),['real']);
  assert.deepEqual(JSON.parse(data.get(SYNTHETIC_ARCHIVE_KEY)),[demo]);
  assert.deepEqual(JSON.parse(data.get(MISSION_STORAGE_KEY)),[real]);
  const original=JSON.stringify([demo,real]);let writes=0;
  const failure=restoreMissions({getItem:key=>key===MISSION_STORAGE_KEY?original:null,setItem:()=>{writes++;throw Error('quota');}},()=> 'new');
  assert.match(failure.error,/原数据已保留/);assert.equal(writes,1);
});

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
