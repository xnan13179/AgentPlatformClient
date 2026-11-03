// Descriptive fixture only: no filesystem writes or deployment transport.
export function createHoneyDeployment(target) {
    const shared = target.id === 'files';
    return { id: 'HONEY-' + target.id, nodeId: target.id, asset: target.name, ip: target.ip,
        name: shared ? '共享访问蜜点' : '财务文档蜜点', kind: '文件诱饵', file: shared ? 'service-access.txt' : 'budget-review.xlsx',
        path: shared ? '/srv/shared/ops/service-access.txt' : '/srv/shared/finance/budget-review.xlsx', template: shared ? 'shared-access-v1' : 'finance-document-v1',
        status: '已标记', source: '本地合成部署样例', verified: false,
        sensors: ['文件读取', '文件复制', '主体与进程关联'],
        policy: '只记录读取与关联事件，保留原始证据；不执行阻断。',
        evidence: 'SIM-HONEY-' + target.id,
        parameters: [{ name: '文件类型', value: shared ? 'TXT' : 'XLSX' }, { name: '访问监测', value: '读取 / 复制' }, { name: '关联窗口', value: '60 秒' }]
    };
}
