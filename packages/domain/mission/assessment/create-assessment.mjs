// All findings are synthetic review candidates, never verified vulnerabilities.
export function createAssessment(node) {
    const high = node.id === 'web' || node.id === 'database';
    const candidate = node.id === 'web'
        ? { title: '管理接口访问控制待复核', description: '合成配置显示管理路由与公共服务共用入口，可能扩大未授权访问面。', recommendation: '隔离管理入口，校验认证与权限，补充访问控制测试。', category: '访问控制 / 潜在漏洞', severity: 'high' }
        : node.id === 'database'
            ? { title: '数据库访问边界过宽', description: '合成配置显示数据库允许跨网段访问，未提供认证与加密策略证据。', recommendation: '限制数据库白名单，核查认证、传输加密与账户最小权限。', category: '暴露面 / 配置风险', severity: 'high' }
            : node.id === 'gateway'
                ? { title: '管理面隔离策略待确认', description: '管理服务已登记，缺少访问策略与固件版本证据。', recommendation: '核对管理网段限制、固件版本及安全更新。', category: '边界配置', severity: 'medium' }
                : { title: '补丁与权限基线缺少证据', description: '仅有服务登记信息，缺少补丁、认证和权限策略采集结果。', recommendation: '补充版本、补丁与权限审计记录，再进行漏洞匹配。', category: '证据缺口', severity: 'low' };
    return { nodeId: node.id, asset: node.name, ip: node.ip, severity: high ? 'high' : candidate.severity,
        services: node.id === 'web' ? ['HTTP :80', 'HTTPS :443'] : node.id === 'database' ? ['SQL :5432'] : ['管理服务 :22'],
        summary: node.name + '：' + candidate.title + '；' + (high ? '高风险候选，建议优先复核。' : '需要补充配置与版本证据。'),
        findings: [{ ...candidate, id: 'FIND-' + node.id, evidence: 'SIM-CONFIG-' + node.id, status: '待验证', verified: false }],
        source: '合成分析样例' };
}
