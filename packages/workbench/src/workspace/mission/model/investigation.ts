import type { Investigation, AttackBehavior, HoneyDeployment, Operation, MissionNode } from './types';
export function behaviorChain(value: Investigation): AttackBehavior[] {
  return value.behaviors ?? value.chain.map((e,i)=>({id:'legacy-'+e.id,title:e.behavior??e.title,sequence:i+1,eventIds:[e.id],description:e.action??e.detail}));
}
export function honeyRecords(operations:Operation[],nodes:MissionNode[]):HoneyDeployment[] {
  const records=operations.flatMap(op=>op.deployment?[op.deployment]:[]);
  return [...records,...nodes.filter(n=>n.honey&&!records.some(r=>r.nodeId===n.id)).map(n=>({id:'legacy-'+n.id,nodeId:n.id,asset:n.name,ip:n.ip,name:'文件蜜点',kind:'文件诱饵',status:'已标记',source:n.source,verified:false,sensors:[],evidence:n.discoveredBy}))];
}
