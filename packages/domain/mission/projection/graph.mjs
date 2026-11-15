import { presentDevice } from './device.mjs';
export function projectGraph(operations, cursor) {
    const nodes = new Map(), links = new Map();
    for (const op of operations.slice(0, cursor + 1)) {
        if (op.change.node)
            nodes.set(op.change.node.id, { ...op.change.node, discoveredBy: op.id });
        if (op.change.link)
            links.set(op.change.link.id, { ...op.change.link, createdBy: op.id });
        if (op.change.patch && nodes.has(op.change.patch.id))
            nodes.set(op.change.patch.id, { ...nodes.get(op.change.patch.id), ...op.change.patch });
    }
    return { nodes: [...nodes.values()].map(presentDevice), links: [...links.values()] };
}
