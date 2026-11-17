export function layoutGraph(nodes, links) {
    const adjacency = new Map(nodes.map(n => [n.id, []]));
    for (const l of links) {
        adjacency.get(l.source)?.push(l.target);
        adjacency.get(l.target)?.push(l.source);
    }
    const root = nodes.find(n => n.id === 'gateway') ?? [...nodes].sort((a, b) => adjacency.get(b.id).length - adjacency.get(a.id).length || a.id.localeCompare(b.id))[0];
    const levels = new Map();
    if (root) {
        levels.set(root.id, 0);
        const queue = [root.id];
        for (let i = 0; i < queue.length; i++)
            for (const id of adjacency.get(queue[i]) ?? [])
                if (!levels.has(id)) {
                    levels.set(id, Math.min(3, levels.get(queue[i]) + 1));
                    queue.push(id);
                }
    }
    const rows = new Map();
    for (const n of nodes) {
        const depth = n.external ? (n.type === '外部来源' ? -1 : 4) : levels.get(n.id) ?? 2;
        if (!rows.has(depth))
            rows.set(depth, []);
        rows.get(depth).push(n);
    }
    const output = [];
    let y = 80;
    for (const [, row] of [...rows].sort(([a], [b]) => a - b)) {
        row.sort((a, b) => a.type.localeCompare(b.type) || a.id.localeCompare(b.id));
        const columns = row.length > 16 ? Math.ceil(Math.sqrt(row.length)) : Math.min(4, row.length);
        const gapX = columns > 4 ? 210 : 245;
        for (let i = 0; i < row.length; i++)
            output.push({ ...row[i], x: 550 + (i % columns - (columns - 1) / 2) * gapX, y: y + Math.floor(i / columns) * 170 });
        y += Math.ceil(row.length / columns) * 170 + 40;
    }
    return output;
}
// Chronological serpentine layout for inspecting a single investigation without context noise.
export function layoutAttack(nodes, events) {
    const order = [...new Set(events.flatMap(event => [event.sourceNode, event.targetNode]))];
    const sorted = [...nodes].sort((a, b) => {
        const rank = node => node.type === '外部目的' ? order.length : order.indexOf(node.id);
        return rank(a) - rank(b);
    });
    return sorted.map((node, index) => {
        const row = Math.floor(index / 4), column = row % 2 ? 3 - index % 4 : index % 4;
        return { ...node, x: 180 + column * 260, y: 100 + row * 230 };
    });
}
// Prevent projected device labels from colliding after rotating the shared layout.
export function separateProjected(points) {
    const placed = [];
    for (const p of [...points].sort((a, b) => a.y - b.y || a.id.localeCompare(b.id))) {
        let candidate = { ...p }, found = false;
        for (let row = 0; row < points.length && !found; row++)
            for (const offset of [0, -150, 150, -300, 300, -450, 450]) {
                const next = { ...p, x: p.x + offset, y: p.y + row * 126 };
                if (!placed.some(q => Math.abs(q.x - next.x) < 138 && Math.abs(q.y - next.y) < 126)) {
                    candidate = next;
                    found = true;
                    break;
                }
            }
        placed.push(candidate);
    }
    return placed;
}
export function boundsOf(points, spatial) {
    if (!points.length)
        return { x: -90, y: -50, width: 1100, height: 700 };
    const paddingX = spatial ? 100 : 115, paddingY = 110;
    const xs = points.map(p => p.x), ys = points.map(p => p.y);
    const width = Math.max(700, Math.max(...xs) - Math.min(...xs) + paddingX * 2), height = Math.max(500, Math.max(...ys) - Math.min(...ys) + paddingY * 2);
    return { x: (Math.min(...xs) + Math.max(...xs) - width) / 2, y: (Math.min(...ys) + Math.max(...ys) - height) / 2, width, height };
}
