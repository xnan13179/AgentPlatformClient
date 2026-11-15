// Fixture construction only. This module has no transport or tool execution dependency.
export function buildStory({ nodes, required, id, title, color, origin, destination, tools, rows, summary }) {
    const assets = new Map(nodes.map(node => [node.id, node]));
    if (!required.every(key => assets.has(key)))
        return undefined;
    assets.set('origin', origin);
    assets.set('egress', destination);
    const chain = rows.map(([seconds, eventTitle, from, to, action, toolId, behavior, protocol], index) => {
        const source = assets.get(from), target = assets.get(to);
        if (!source || !target || !tools.some(tool => tool.id === toolId))
            throw new Error('Invalid synthetic investigation endpoint or tool');
        return {
            id: id + '-EV-' + (index + 1), sequence: index + 1, offsetSeconds: seconds,
            time: '+' + String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0'),
            title: eventTitle, action, behavior, toolId, protocol, asset: to === 'egress' ? source.ip : target.ip,
            sourceNode: source.id, targetNode: target.id, sourceAddress: source.ip, destinationAddress: target.ip,
            sourceName: source.name, targetName: target.name, evidence: 'SIM-' + id + '-' + String(index + 1).padStart(2, '0'),
            certainty: '候选环节', detail: action + '。来自合成事件记录，需以真实证据复核。',
        };
    });
    return {
        id: 'CHAIN-' + id, title, color, origin, destination, source: '合成事件与行为样例', summary, chain,
        tools: tools.map(tool => ({ ...tool, evidence: 'SIM-' + id + '-TOOL-' + tool.id })),
        behaviors: [...new Set(chain.map(event => event.behavior))].map((name, index) => ({
            id: id + '-BEH-' + index, title: name, sequence: index + 1, eventIds: chain.filter(event => event.behavior === name).map(event => event.id),
            description: '关联' + name + '阶段的候选事件与证据。',
        })),
        attribution: { conclusion: '身份未确认', confidence: '证据不足', clues: ['来源地址：' + origin.ip, '出站地址：' + destination.ip, '会话与访问主体的候选关联'], gaps: ['真实登录主体与会话证据', '跨主机时间一致性与进程证据'], evidence: [chain[0].evidence, chain.at(-1).evidence] },
        family: { conclusion: '具体家族未归类', category: '身份访问 / 自动化执行行为候选', confidence: '证据不足', traits: ['身份访问与跨服务活动', '自动化流程与出站候选关联'], gaps: ['样本哈希与代码证据', '可复核的家族特征命中'], evidence: [chain[2].evidence, chain.at(-1).evidence] },
    };
}
