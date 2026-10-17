export function attackGraph(nodes, investigation) {
    const endpoints = [investigation?.origin, investigation?.destination].filter(Boolean);
    const external = endpoints.filter(p => !nodes.some(n => n.id === p.id)).map(p => ({ ...p, x: 0, y: 0, risk: false, honey: false, services: [], source: investigation.source, external: true }));
    const all = [...nodes, ...external], ids = new Set(all.map(n => n.id));
    const events = (investigation?.chain ?? []).map(e => ({ ...e, sourceNode: e.sourceNode ?? nodes.find(n => n.ip === e.asset)?.id, targetNode: e.targetNode ?? nodes.find(n => n.ip === e.asset)?.id })).filter(e => ids.has(e.sourceNode) && ids.has(e.targetNode));
    return { nodes: all, events, chainIds: [...new Set(events.flatMap(e => [e.sourceNode, e.targetNode]))] };
}
