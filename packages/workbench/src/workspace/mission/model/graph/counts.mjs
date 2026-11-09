export function resourceCounts(nodes) {
    const resources = nodes.filter(node => node.type !== '采集器' && node.ip !== 'Agent' && !node.external);
    const candidates = resources.filter(node => node.observationState === 'candidate').length;
    const responded = resources.filter(node => node.observationState === 'responded').length;
    return { responded, candidates, observers: nodes.length - resources.length, observed: resources.length - candidates - responded };
}
export function resourceCountLabel(nodes) {
    const counts = resourceCounts(nodes);
    return `${counts.responded} 响应${counts.candidates ? ` · ${counts.candidates} 地址记录` : ''}${counts.observed ? ` · ${counts.observed} 观测资源` : ''}`;
}
