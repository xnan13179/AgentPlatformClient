const intersects = (a, b) => a.x < b.x + b.width + 12 && a.x + a.width + 12 > b.x && a.y < b.y + b.height + 12 && a.y + a.height + 12 > b.y;
// Local actions share a branch with separate rows instead of nested loops.
// This projection preserves every event and its asset identity.
export function attackRoutes(events, positions, spatial) {
    const routes = [], branches = [], bounds = [];
    const radius = spatial ? 62 : 94;
    const occupied = [...positions.values()].map(p => ({ x: p.x - radius, y: p.y - 60, width: radius * 2, height: 155 }));
    const local = new Map();
    for (const event of events)
        if (event.sourceNode === event.targetNode && positions.has(event.sourceNode)) {
            if (!local.has(event.sourceNode))
                local.set(event.sourceNode, []);
            local.get(event.sourceNode).push(event);
        }
    for (const [id, items] of local) {
        const p = positions.get(id), height = items.length * 42 + 30;
        let panel;
        for (let offset = 0; !panel; offset++)
            for (const direction of [1, -1]) {
                const candidate = { x: p.x + (direction === 1 ? radius + 65 : -radius - 265), y: p.y - height / 2 + offset * 75, width: 200, height };
                if (!occupied.some(box => intersects(candidate, box))) {
                    panel = { ...candidate, direction };
                    break;
                }
            }
        occupied.push(panel);
        bounds.push({ x: panel.x, y: panel.y }, { x: panel.x + panel.width, y: panel.y + panel.height });
        const stemX = panel.direction === 1 ? panel.x - 18 : panel.x + panel.width + 18;
        const anchorX = p.x + radius * panel.direction;
        const middleY = panel.y + height / 2;
        branches.push({ id, panel, path: `M${anchorX} ${p.y} C${stemX} ${p.y} ${anchorX} ${middleY} ${stemX} ${middleY} M${stemX} ${panel.y + 40} V${panel.y + height - 22}` });
        items.forEach((event, index) => {
            const y = panel.y + 40 + index * 42;
            routes.push({ event, local: true, path: `M${stemX} ${y} H${panel.direction === 1 ? panel.x : panel.x + panel.width}`, badge: { x: panel.x + 10, y: y - 15, width: 180, height: 30 } });
        });
    }
    for (const [index, event] of events.entries()) {
        if (event.sourceNode === event.targetNode)
            continue;
        const a = positions.get(event.sourceNode), b = positions.get(event.targetNode);
        if (!a || !b)
            continue;
        const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy) || 1;
        const start = { x: a.x + dx / length * (spatial ? 45 : 58), y: a.y + dy / length * (spatial ? 45 : 58) };
        const end = { x: b.x - dx / length * (spatial ? 50 : 60), y: b.y - dy / length * (spatial ? 50 : 60) };
        const bend = 35 + (index % 2) * 18;
        const c1 = { x: start.x - dy / length * bend, y: start.y + dx / length * bend };
        const c2 = { x: end.x - dy / length * bend, y: end.y + dx / length * bend };
        const mid = { x: (start.x + 3 * c1.x + 3 * c2.x + end.x) / 8, y: (start.y + 3 * c1.y + 3 * c2.y + end.y) / 8 };
        let badge = { x: mid.x - 15, y: mid.y - 15, width: 30, height: 30 };
        for (let distance = 32; occupied.some(box => intersects(badge, box)); distance += 32) {
            const offsets = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]];
            const candidate = offsets.map(([x, y]) => ({ ...badge, x: mid.x - 15 + x * distance, y: mid.y - 15 + y * distance }))
                .find(rect => !occupied.some(box => intersects(rect, box)));
            if (candidate) {
                badge = candidate;
                break;
            }
        }
        occupied.push(badge);
        bounds.push({ x: badge.x, y: badge.y }, { x: badge.x + 30, y: badge.y + 30 });
        const leader = Math.hypot(badge.x + 15 - mid.x, badge.y + 15 - mid.y) > 20
            ? `M${mid.x} ${mid.y} L${badge.x + 15} ${badge.y + 15}` : undefined;
        routes.push({ event, local: false, path: `M${start.x} ${start.y} C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${end.x} ${end.y}`, badge, leader });
    }
    routes.sort((a, b) => events.indexOf(a.event) - events.indexOf(b.event));
    return { routes, branches, bounds };
}
