const test=require('node:test'),assert=require('node:assert/strict');
const load=()=>Promise.all([import('../../../packages/workbench/src/task/progress/task-progress.mjs'),import('../../../packages/domain/execution/plan.mjs')]);
test('demo progress remains explicit, prior step outputs survive advancement and projection never mutates task',async()=>{
 const [{describeProgress},engine]=await load();let p=engine.startPlan(engine.createPlan(['192.0.2.1','192.0.2.2']));p=engine.advancePlan(p,15);const before=JSON.stringify(p);const cards=describeProgress(p);
 assert.equal(cards[0].status,'completed');assert.ok(cards[0].rows.some(r=>r.includes('192.0.2.1')));assert.match(cards[0].rows[0],/不表示/);assert.equal(cards[1].status,'running');assert.equal(JSON.stringify(p),before);
});
test('manual and skipped steps explain required input and do not claim verification',async()=>{
 const [{describeProgress},e]=await load();let p=e.createPlan(['192.0.2.1']);p=e.configureStep(p,'discovery','manual');p=e.configureStep(p,'risks','skip','未授权漏洞检查');p=e.startPlan(p);const cards=describeProgress(p);assert.equal(cards[0].status,'waiting_manual');assert.match(cards[0].next,/来源、时间/);assert.deepEqual(cards[0].rows,[]);
 p=e.controlPlan(p,'cancel');assert.match(describeProgress(p)[1].next,/已取消/);
});
test('real inventory exposes partial records, failure, omissions and original provenance',async()=>{
 const [{describeProgress},e]=await load();const p=e.createPlan(['192.0.2.1']);p.executor='windows-local';p.steps[0].status='completed';
 const run={plan:p,inventory:{executionPoint:'fixture-machine',steps:[{id:'discovery',status:'failed',attempts:2,records:[{ip:'192.0.2.1'}],notes:['权限不足'],error:'无法读取网卡',omitted:3}]}};
 const card=describeProgress(p,run)[0];assert.equal(card.status,'failed');assert.match(card.rows[0],/192.0.2.1/);assert.ok(card.issues.includes('无法读取网卡'));assert.ok(card.issues.some(x=>x.includes('3 条')));assert.match(card.next,/重试/);
});
test('TCP timeouts remain gaps, zero returned results are not fabricated as discovered assets',async()=>{
 const [{describeProgress},e]=await load();const p=e.createPlan(['192.0.2.1']);p.executor='tcp-connect';const run={plan:p,collection:{processed:1,targets:p.scope,activeTarget:null,results:[{target:'192.0.2.1',ports:[{port:443,status:'timeout'}],note:''}]}};
 const card=describeProgress(p,run)[0];assert.match(card.rows[0],/超时/);assert.match(card.issues[0],/不能据此断定/);assert.equal(describeProgress(p)[0].rows.length,0);
});

test('demo detail uses existing snapshot records instead of inventing service and connection findings',async()=>{
 const [{describeProgress},e]=await load();let p=e.startPlan(e.createPlan(['192.0.2.1']));p=e.advancePlan(p,15);p=e.advancePlan(p,15);
 const sample={nodes:[{id:'a',name:'样例设备',ip:'192.0.2.1',ports:[443],type:'server',risk:false,managed:false}],edges:[],warnings:[]};
 assert.ok(describeProgress(p,null,sample)[1].rows.some(r=>r.includes('443')));assert.ok(describeProgress(p,null,sample)[1].rows.some(r=>r.includes('已有记录')));
});
