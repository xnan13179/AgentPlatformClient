// Display defaults do not rewrite the original device evidence.
export function presentDevice(node) {
    if (node.observationState === 'candidate' || node.external || node.id === 'agent-observer') return node;
    const fallback = node.type === '未知设备' || node.type === '终端';
    const names = [...(node.hostnames ?? []), ...(node.identity?.observations ?? []).flatMap(item => item.attributes?.computerName ? [String(item.attributes.computerName)] : [])];
    const name = node.name === node.ip
        ? names.find(value => /(?:^|[._-])(?:desktop|destop|laptop|notebook|workstation)[-_]/i.test(value)) ?? names[0] ?? node.name
        : node.name;
    return {
        ...node, name,
        ...(fallback ? { type: '主机', groupKey: '主机' } : {}),
        ...(fallback && node.identity ? { identity: { ...node.identity, deviceType: '主机', summary: node.identity.summary.replace('未知设备', '电脑主机').replace('终端', '电脑主机') } } : {}),
    };
}
