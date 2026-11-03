// Synthetic story data. Tools are descriptions, never commands to execute.
export function createApplicationInvestigation(target, nodes = [target]) {
    const gateway = nodes.find(n => n.id === 'gateway') ?? target;
    const database = nodes.find(n => n.id === 'database') ?? target;
    const origin = { id: 'attack-origin', name: '外部来源', ip: '203.0.113.42', type: '外部来源' };
    const destination = { id: 'attack-egress', name: '出站目的', ip: '198.51.100.27', type: '外部目的' };
    const tools = [
        { id: 'http-client', name: 'HTTP 客户端', category: '访问工具', description: '模拟请求访问入口与业务接口。', evidence: 'SIM-HTTP-01' },
        { id: 'script-engine', name: 'PowerShell', category: '脚本执行', description: '进程样例中的解释器名称；未实际执行脚本。', evidence: 'SIM-PROC-03' },
        { id: 'file-reader', name: '文件读取器', category: '文件访问', description: '模拟读取文档并触发蜜点传感记录。', evidence: 'SIM-FILE-04' },
        { id: 'sql-client', name: 'SQL 客户端', category: '数据访问', description: '模拟应用到数据库的访问序列。', evidence: 'SIM-SQL-05' },
        { id: 'tls-client', name: 'TLS 客户端', category: '出站通信', description: '模拟连接样例，不能单独确认 C2。', evidence: 'SIM-NET-06' }
    ];
    const rows = [
        ['00:00', 0, '入口访问', origin, gateway, '向边界入口发送 HTTP 请求', 'http-client', '初始访问', 'HTTP / 443', 'SIM-HTTP-01'],
        ['+00:05', 5, '业务接口访问', gateway, target, '入口转发到应用服务并留下访问记录', 'http-client', '初始访问', 'HTTP / 443', 'SIM-HTTP-02'],
        ['+00:12', 12, '可疑执行', target, target, '应用进程样例关联解释器调用', 'script-engine', '执行行为', '进程事件', 'SIM-PROC-03'],
        ['+00:28', 28, '诱饵文件读取', target, target, '读取 budget-review.xlsx，触发文件蜜点事件', 'file-reader', '收集行为', '文件读取', 'SIM-FILE-04'],
        ['+00:35', 35, '数据库访问', target, database, '应用主体访问业务数据库，登记候选横向关联', 'sql-client', '收集行为', 'SQL / 5432', 'SIM-SQL-05'],
        ['+00:41', 41, '出站通信线索', database, destination, '登记到外部目的地址的 TLS 连接', 'tls-client', '出站行为', 'TLS / 443', 'SIM-NET-06']
    ];
    const chain = rows.map(([time, offsetSeconds, title, a, b, action, toolId, behavior, protocol, evidence], i) => ({
        id: 'EV-' + String(i + 1).padStart(2, '0'), sequence: i + 1, time, offsetSeconds, title, action, behavior, toolId, protocol,
        asset: b.id === destination.id ? a.ip : b.ip, sourceNode: a.id, targetNode: b.id, sourceAddress: a.ip, destinationAddress: b.ip,
        sourceName: a.name, targetName: b.name, evidence, certainty: '候选环节',
        detail: action + '。此环节来自合成事件记录，需以真实证据复核。'
    }));
    const behaviors = ['初始访问', '执行行为', '收集行为', '出站行为'].map((title, i) => ({
        id: 'BEH-' + (i + 1), title, sequence: i + 1, eventIds: chain.filter(e => e.behavior === title).map(e => e.id),
        description: ['外部来源经入口访问业务服务', '应用进程关联脚本解释器', '文件蜜点触发与数据库访问关联', '关联外部目的连接，保留通信证据缺口'][i]
    }));
    const primary = { id: 'CHAIN-' + target.id, title: '应用服务访问与文档诱饵链', color: '#c63c54', source: '合成事件与行为样例', origin, destination, tools, behaviors, chain,
        summary: '候选攻击链已重建；组织身份与具体家族证据不足，保留待复核结论。',
        attribution: { conclusion: '身份未确认', confidence: '证据不足', clues: ['来源地址：' + origin.ip, '出站地址：' + destination.ip, '行为线索：解释器调用、诱饵文件读取'], gaps: ['真实访问与进程证据', '基础设施关联与时间一致性', '可交叉验证的组织特征'], evidence: ['SIM-HTTP-01', 'SIM-PROC-03', 'SIM-NET-06'] },
        family: { conclusion: '具体家族未归类', category: '脚本化执行 / 文件访问行为候选', confidence: '证据不足', traits: ['解释器调用模式', '文件收集行为候选', '出站通信候选'], gaps: ['样本哈希与代码特征', '配置、协议与加密特征', '可追溯的家族规则命中'], evidence: ['SIM-PROC-03', 'SIM-FILE-04'] }
    };
    return primary;
}
