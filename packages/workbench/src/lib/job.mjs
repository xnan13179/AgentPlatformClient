export const stages=['资产发现','服务梳理','连接分析','风险复核','布点建议','体检报告'];
export const freshJob=(duration=90)=>({status:'idle',elapsed:0,duration,startedAt:'',updates:[]});
export function advanceJob(job,seconds=1){
 if(job.status!=='running')return job;
 const elapsed=Math.min(job.duration,job.elapsed+Math.max(0,seconds));
 return {...job,elapsed,status:elapsed>=job.duration?'completed':'running'};
}
export function jobStage(job){return job.stage??Math.min(5,Math.floor(job.elapsed/job.duration*6));}
export function discoveredCount(job,total){if(job.discoveryProgress!==undefined)return Math.floor(job.discoveryProgress*total);return job.status==='idle'?total:Math.min(total,Math.floor(job.elapsed/(job.duration/6)*total));}
export function recoverJob(job){return {...job,status:job.status==='running'?'paused':job.status};}
