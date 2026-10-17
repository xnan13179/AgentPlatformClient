import type { HoneyDeployment, Operation, MissionNode } from './types';
export function honeyRecords(operations: Operation[], nodes: MissionNode[]): HoneyDeployment[] {
    const records = operations.flatMap(op => op.deployment ? [op.deployment] : []);
    return [...records, ...nodes.filter(n => n.honey && !records.some(r => r.nodeId === n.id)).map(n => ({ id: 'legacy-' + n.id, nodeId: n.id, asset: n.name, ip: n.ip, name: '文件蜜点', kind: '文件诱饵', status: '已标记', source: n.source, verified: false, sensors: [], evidence: n.discoveredBy }))];
}
