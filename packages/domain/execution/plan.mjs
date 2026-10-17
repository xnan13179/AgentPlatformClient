export const definitions=[
 ['discovery','资产发现',[]],['services','服务梳理',['discovery']],['connections','连接分析',['discovery']],
 ['risks','风险复核',['services']],['placement','布点建议',['connections','risks']],['report','体检报告',['placement']]
];
const terminal=new Set(['completed','reused','skipped','reported']);
const now=()=>new Date().toISOString();
function record(plan,type,text,stepId){const sequence=plan.events.length+1;plan.events.push({id:plan.id+':'+sequence,sequence,type,stepId,at:now(),text});}
function copy(plan){return structuredClone(plan);}
function changed(plan){plan.version++;return plan;}
export function createPlan(scope=[],mode='collaborative',duration=90){return {schemaVersion:1,id:crypto.randomUUID(),version:1,mode,status:'draft',scope:[...new Set(scope)],duration,elapsed:0,startedAt:'',steps:definitions.map(([id,title,dependsOn])=>({id,title,dependsOn,choice:'agent',status:'pending',elapsed:0,reason:''})),evidence:[],events:[],executor:'demo'};}
export function recoverPlan(plan){if(!plan||plan.schemaVersion!==1||!Array.isArray(plan.steps))return createPlan();if(plan.status==='running'){const p=copy(plan);p.status='paused';record(p,'run.recovered','客户端已重启，回放已暂停；确认后继续。');return changed(p)}return plan;}
export function validateEvidence(plan,stepId,evidence,at=Date.now()){
 if(!evidence||evidence.kind!==stepId)throw Error('结果类型必须与当前步骤一致。');
 if(!Array.isArray(evidence.targets)||plan.scope.some(t=>!evidence.targets.includes(t)))throw Error('结果未覆盖本任务全部目标。可调整任务范围后另建计划。');
 const time=Date.parse(evidence.observedAt);if(!Number.isFinite(time)||time>at+300000||at-time>86400000)throw Error('结果应为过去 24 小时内的记录，且不能来自未来。');
 if(typeof evidence.source!=='string'||!evidence.source.trim()||typeof evidence.summary!=='string'||!evidence.summary.trim())throw Error('请填写来源和结果摘要。');
 if(evidence.source.includes('请填写')||evidence.summary.includes('请填写'))throw Error('请用实际来源与摘要替换模板占位文字。');
 if(evidence.source.length>200||evidence.summary.length>4000)throw Error('来源或摘要过长。');
 if(!Array.isArray(evidence.records)||!evidence.records.length||evidence.records.length>300)throw Error('需要 1–300 条结构化记录。');
 if(plan.scope.some(t=>!evidence.records.some(r=>r&&r.target===t)))throw Error('每个目标必须有对应的结构化记录。');
 for(const r of evidence.records){if(!r||!plan.scope.includes(r.target))throw Error('记录包含任务范围外的目标。');if(stepId==='discovery'&&typeof r.name!=='string')throw Error('资产记录缺少 name。');if(stepId==='services'&&(!Array.isArray(r.ports)||r.ports.some(p=>!Number.isInteger(p)||p<1||p>65535)))throw Error('服务记录需要有效 ports 数组。');if(!['discovery','services'].includes(stepId)&&typeof r.result!=='string')throw Error('当前步骤的记录需要 result 字段。');}
 return true;
}
export function configureStep(plan,stepId,choice,reason=''){
 if(!['draft','paused','waiting_manual'].includes(plan.status))throw Error('请先暂停执行，再调整尚未开始的步骤。');
 if(!['agent','manual','reuse','skip'].includes(choice))throw Error('执行方式无效。');
 const p=copy(plan),step=p.steps.find(s=>s.id===stepId);if(!step||!['pending','waiting_manual'].includes(step.status))throw Error('已开始或结束的步骤不能直接改写，请新建运行。');
 if(choice==='skip'&&!reason.trim())throw Error('跳过步骤需要填写原因。');
 if(reason.length>1000)throw Error('原因最多 1000 字。');
 step.choice=choice;step.reason=reason;step.status='pending';delete step.evidenceId;
 record(p,'plan.changed',`${step.title}：${{agent:'交给 Agent',manual:'人工接管',reuse:'等待导入结果',skip:'按约束跳过'}[choice]}${reason?'；'+reason:''}`,step.id);return changed(p);
}
export function addEvidence(plan,stepId,input,origin='imported'){
 if(!['draft','running','paused','waiting_manual'].includes(plan.status))throw Error('本次运行已结束，请新建运行提交结果。');
 const p=copy(plan),step=p.steps.find(s=>s.id===stepId);if(!step||!['pending','waiting_manual'].includes(step.status))throw Error('该步骤已开始或结束，不能替换结果。');
 if(!['manual','reuse'].includes(step.choice))throw Error('请先将步骤设为人工接管或复用结果。');
 validateEvidence(p,stepId,input);const evidence={...input,id:crypto.randomUUID(),origin,verified:false};p.evidence.push(evidence);step.evidenceId=evidence.id;
 record(p,'evidence.added',`${step.title}：收到${origin==='manual'?'人工提交':'导入'}结果；范围与时效校验通过，来源真实性尚未独立验证。`,step.id);
 // Paused runs stay paused. Waiting runs may resume when a dependency becomes available.
 if(p.status==='waiting_manual')p.status='running';return changed(p);
}
function schedule(p){
 for(const step of p.steps){
  if(!['pending','waiting_manual'].includes(step.status)||!step.dependsOn.every(id=>terminal.has(p.steps.find(s=>s.id===id).status)))continue;
  if(step.choice==='skip'){step.status='skipped';record(p,'step.skipped',`${step.title}已跳过：${step.reason}。未执行不代表检查通过。`,step.id);continue;}
  if(['manual','reuse'].includes(step.choice)){
   const evidence=p.evidence.find(e=>e.id===step.evidenceId);
   if(evidence){try{validateEvidence(p,step.id,evidence)}catch(e){delete step.evidenceId;record(p,'evidence.expired',`${step.title}结果不再可复用：${e.message}`,step.id);step.status='waiting_manual';continue;}
    step.status=step.choice==='manual'?'reported':'reused';record(p,'step.reused',`${step.title}：${step.status==='reported'?'采用人工提交':'复用已有结果'}，依据 ${evidence.id}；未自动验证。`,step.id);
   }else if(step.status!=='waiting_manual'){step.status='waiting_manual';record(p,'step.waiting',`${step.title}等待${step.choice==='manual'?'人工结果':'导入结果'}；可以继续执行不依赖它的步骤。`,step.id);}
   continue;
  }
  if(!p.steps.some(s=>s.status==='running')){step.status='running';record(p,'step.started',`开始${step.title} · 观测数据回放。`,step.id);}
 }
 if(p.steps.every(s=>terminal.has(s.status))){p.status='completed';record(p,'run.completed','计划已结束。请在报告中检查跳过项、人工结果与未验证信息。');}
 else if(!p.steps.some(s=>s.status==='running'))p.status='waiting_manual';
}
export function startPlan(plan){
 if(!['draft','paused','waiting_manual'].includes(plan.status))throw Error('当前运行不能启动。');
 if(!plan.scope.length)throw Error('请先选择任务目标。');
 const p=copy(plan);p.status='running';if(!p.startedAt)p.startedAt=now();record(p,'run.started',`${p.mode==='automatic'?'全自动':'协作'}模式开始；执行范围 ${p.scope.length} 个目标，当前使用演示执行器。`);schedule(p);return changed(p);
}
export function controlPlan(plan,action){const p=copy(plan);if(action==='pause'&&['running','waiting_manual'].includes(p.status)){p.status='paused';record(p,'run.paused','计划已暂停，现有结果保留。');}else if(action==='cancel'&&['running','paused','waiting_manual'].includes(p.status)){p.status='cancelled';record(p,'run.cancelled','计划已取消，跳过和未完成项不计为检查通过。');}else throw Error('当前状态不支持此操作。');return changed(p);}
export function advancePlan(plan,seconds){
 if(plan.status!=='running'||!Number.isFinite(seconds)||seconds<=0)return plan;
 const p=copy(plan),step=p.steps.find(s=>s.status==='running');if(!step){schedule(p);return changed(p)}
 const before=step.elapsed,delta=Math.min(seconds,p.duration/6-before);step.elapsed+=delta;p.elapsed+=delta;
 if(Math.floor(step.elapsed/5)>Math.floor(before/5))record(p,'step.progress',`${step.title}：回放处理中，已用 ${Math.floor(step.elapsed)} 秒。`,step.id);
 if(step.elapsed>=p.duration/6){step.status='completed';record(p,'step.completed',`${step.title}回放完成；未调用真实扫描或部署工具。`,step.id);schedule(p)}
 return changed(p);
}
export function planToJob(plan){const current=plan.steps.findIndex(s=>s.status==='running'||s.status==='waiting_manual'),done=plan.steps.filter(s=>terminal.has(s.status)).length;const discovery=plan.steps[0];return {status:plan.status==='draft'?'idle':plan.status,elapsed:plan.elapsed,duration:plan.duration,startedAt:plan.startedAt,updates:plan.events.map(e=>({id:e.id,text:e.text,at:new Date(e.at).toLocaleTimeString('zh-CN',{hour12:false})})),stage:current<0?5:current,progress:Math.round((done+plan.steps.filter(s=>s.status==='running').reduce((n,s)=>n+s.elapsed/(plan.duration/6),0))/6*100),discoveryProgress:terminal.has(discovery.status)?(discovery.status==='skipped'?0:1):discovery.elapsed/(plan.duration/6)};}
