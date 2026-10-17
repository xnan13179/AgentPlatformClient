// Descriptive event fixtures only; no tool or network execution.
export function createLateralInvestigation(nodes) {
    const byId = new Map(nodes.map(node => [node.id, node]));
    if (!['vpn', 'office', 'auth', 'files', 'backup', 'finance', 'archive'].every(id => byId.has(id)))
        return undefined;
    const origin = { id: 'lateral-origin', name: '远程接入来源', ip: '203.0.113.87', type: '外部来源' };
    const destination = { id: 'lateral-egress', name: '共享出站目的', ip: '198.51.100.88', type: '外部目的' };
    const endpoint = id => id === 'origin' ? origin : id === 'egress' ? destination : byId.get(id);
    const tools = [
        { id: 'vpn-client', name: '远程接入客户端', category: '会话访问', description: '合成会话样例中的客户端类型。' },
        { id: 'winrm', name: '远程管理客户端', category: '远程执行', description: '关联办公进程样例与远程管理事件，未实际执行命令。' },
        { id: 'ldap', name: '目录查询客户端', category: '身份查询', description: '合成目录访问事件，身份仍需复核。' },
        { id: 'smb', name: 'SMB 客户端', category: '共享访问', description: '合成共享访问与文件蜜点读取记录。' },
        { id: 'archive-tool', name: '归档工具', category: '数据收集', description: '归档行为样例中的工具类型，不包含可执行指令。' },
        { id: 'tls', name: 'TLS 客户端', category: '出站通信', description: '两个内部节点与同一外部目的的合成连接记录。' },
    ].map(tool => ({ ...tool, evidence: 'SIM-LAT-TOOL-' + tool.id }));
    const rows = [
        [0, '远程入口会话', 'origin', 'vpn', '登记远程入口会话与来源地址', 'vpn-client', '入口访问', 'TLS / 443'],
        [9, '办公会话关联', 'vpn', 'office', '入口会话与办公终端访问记录建立候选关联', 'vpn-client', '入口访问', '远程会话'],
        [18, '远程进程活动', 'office', 'office', '办公进程样例出现远程管理客户端活动', 'winrm', '执行行为', '进程事件'],
        [34, '目录身份查询', 'office', 'auth', '查询目录服务，登记会话主体和身份关联缺口', 'ldap', '身份查询', 'LDAP / 389'],
        [51, '共享服务访问', 'auth', 'files', '同一主体访问文件共享，保留目录与文件访问关联证据', 'smb', '横向访问', 'SMB / 445'],
        [64, '共享蜜点读取', 'files', 'files', '读取 service-access.txt，触发共享文件蜜点记录', 'smb', '文件收集', '文件读取'],
        [82, '备份目录访问', 'files', 'backup', '访问备份目录，形成第一条横向分支', 'smb', '横向访问', 'SMB / 445'],
        [86, '财务服务访问', 'files', 'finance', '同一主体访问财务服务，形成第二条横向分支', 'winrm', '横向访问', 'WinRM / 5985'],
        [103, '归档数据收集', 'finance', 'archive', '财务服务主体关联归档读取与打包行为样例', 'archive-tool', '文件收集', '归档事件'],
        [124, '备份出站连接', 'backup', 'egress', '备份节点与外部目的建立候选连接', 'tls', '出站关联', 'TLS / 443'],
        [131, '归档出站连接', 'archive', 'egress', '归档节点连接同一外部目的，关联两条出站分支', 'tls', '出站关联', 'TLS / 443'],
    ];
    const chain = rows.map(([seconds, title, from, to, action, toolId, behavior, protocol], index) => {
        const a = endpoint(from), b = endpoint(to);
        return { id: 'LAT-EV-' + (index + 1), sequence: index + 1, time: '+' + String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0'), offsetSeconds: seconds, title, action, behavior, toolId, protocol,
            asset: to === 'egress' ? a.ip : b.ip, sourceNode: a.id, targetNode: b.id, sourceAddress: a.ip, destinationAddress: b.ip, sourceName: a.name, targetName: b.name,
            evidence: 'SIM-LAT-' + String(index + 1).padStart(2, '0'), certainty: '候选环节', detail: action + '。来自合成事件记录，需以真实证据复核。' };
    });
    return { id: 'CHAIN-lateral', title: '远程会话与共享文件横向访问链', color: '#7953be', source: '合成事件与行为样例', origin, destination, tools, chain,
        behaviors: [...new Set(chain.map(event => event.behavior))].map((title, index) => ({ id: 'LAT-BEH-' + index, sequence: index + 1, title, eventIds: chain.filter(event => event.behavior === title).map(event => event.id), description: '关联' + title + '阶段的候选事件与证据。' })),
        summary: '远程入口、身份查询、共享访问与两条出站分支已建立候选关联；行为关联不等于组织身份确认。',
        attribution: { conclusion: '身份未确认', confidence: '证据不足', clues: ['来源地址：' + origin.ip, '同一会话主体的目录与共享访问候选', '两个节点访问同一外部目的'], gaps: ['真实登录主体与会话令牌证据', '跨主机时间一致性和父子进程证据'], evidence: ['SIM-LAT-01', 'SIM-LAT-04', 'SIM-LAT-10', 'SIM-LAT-11'] },
        family: { conclusion: '具体家族未归类', category: '远程管理 / 共享访问行为候选', confidence: '证据不足', traits: ['目录查询与共享访问', '两条数据收集及出站分支'], gaps: ['样本哈希与代码证据', '可复核的家族特征命中'], evidence: ['SIM-LAT-06', 'SIM-LAT-09'] } };
}
