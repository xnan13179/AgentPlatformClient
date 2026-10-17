// Local conversation context is a domain projection, independent of chat UI and persistence.
export function missionContext({ session, graph, node, operation, target }) {
    if (operation && target !== 'node')
        return `${operation.id} · ${operation.title}\n${operation.output}\n证据：${operation.evidence}`;
    if (node)
        return `${node.name} · ${node.ip}\n类型：${node.type}\n服务：${node.services.join('、') || '等待分析'}\n发现记录：${node.discoveredBy}`;
    return `当前范围 ${session.scope}，快照包含 ${graph.nodes.length} 个节点、${graph.links.length} 条连接。`;
}
