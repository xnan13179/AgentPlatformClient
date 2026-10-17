import { attackGraph } from './attack.mjs';
export function investigationCases(value) {
    const cases = value?.incidents?.length ? value.incidents : value ? [value] : [];
    return cases.map((item, index) => item.id ? item : { ...item, id: 'legacy-chain-' + index });
}
// The overview merges only explicit endpoints. Shared assets keep a single node and all memberships.
export function investigationGraph(nodes, value, caseId = '') {
    const cases = investigationCases(value);
    const active = cases.find(item => item.id === caseId);
    const visible = active ? [active] : cases;
    const merged = new Map(nodes.map(node => [node.id, node]));
    const events = [], membership = new Map();
    for (const [index, item] of visible.entries()) {
        const graph = attackGraph(nodes, item), color = item.color ?? ['#c63c54', '#7953be', '#b66b12'][index % 3];
        for (const node of graph.nodes)
            merged.set(node.id, node);
        for (const id of graph.chainIds) {
            if (!membership.has(id))
                membership.set(id, []);
            membership.get(id).push({ id: item.id, title: item.title, color });
        }
        events.push(...graph.events.map(event => ({ ...event, investigationId: item.id, attackColor: color })));
    }
    return { nodes: [...merged.values()], events, chainIds: [...membership.keys()], membership, cases, active };
}
