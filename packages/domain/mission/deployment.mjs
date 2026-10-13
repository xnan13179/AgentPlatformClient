// Descriptive fixture only: no filesystem writes or deployment transport.
export function createHoneyDeployment(target) {
  return { id: 'HONEY-' + target.id, nodeId: target.id, asset: target.name, ip: target.ip,
    name: '财务文档蜜点', kind: '文件诱饵', file: 'budget-review.xlsx',
    path: '/srv/shared/finance/budget-review.xlsx', template: 'finance-document-v1',
    status: '已标记', source: '本地合成部署样例', verified: false,
    sensors: ['文件读取', '文件复制', '主体与进程关联'],
    policy: '只记录读取与关联事件，保留原始证据；不执行阻断。',
    evidence: 'SIM-HONEY-' + target.id,
    parameters: [{ name: '文件类型', value: 'XLSX' }, { name: '访问监测', value: '读取 / 复制' }, { name: '关联窗口', value: '60 秒' }]
  };
}
