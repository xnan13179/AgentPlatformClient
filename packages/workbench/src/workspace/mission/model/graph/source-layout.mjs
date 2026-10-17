// Arrange each origin in its own lane. Shared assets retain their first position;
// a cross-lane link represents a shared asset instead of duplicating its identity.
export function layoutSources(nodes, cases) {
    const byId = new Map(nodes.map(node => [node.id, node]));
    const placed = new Map(), slots = [];
    for (const [lane, item] of cases.entries()) {
        const ids = [...new Set(item.chain.flatMap(event => [event.sourceNode, event.targetNode]))];
        const destination = ids.indexOf(item.destination?.id);
        if (destination >= 0)
            ids.push(...ids.splice(destination, 1));
        let index = 0;
        for (const id of ids) {
            if (!byId.has(id) || placed.has(id))
                continue;
            const row = Math.floor(index / 2), column = row % 2 ? 1 - index % 2 : index % 2;
            placed.set(id, { ...byId.get(id), x: 180 + lane * 560 + column * 245, y: 100 + row * 195 });
            index++;
        }
        for (let rest = index; rest < 10; rest++) {
            const row = Math.floor(rest / 2), column = row % 2 ? 1 - rest % 2 : rest % 2;
            slots.push({ x: 180 + lane * 560 + column * 245, y: 100 + row * 195 });
        }
    }
    let extra = 0;
    for (const node of nodes)
        if (!placed.has(node.id)) {
            const point = slots.shift() ?? { x: 180 + (extra % 6) * 280, y: 1100 + Math.floor(extra++ / 6) * 195 };
            placed.set(node.id, { ...node, ...point });
        }
    return [...placed.values()];
}
