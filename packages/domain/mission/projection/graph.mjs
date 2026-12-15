import { presentDevice } from './device.mjs';
import { mergeIdentity } from './device-category.mjs';
export function projectGraph(operations, cursor) {
    const nodes = new Map(), links = new Map();
    for (const op of operations.slice(0, cursor + 1)) {
        if (op.change.node)
            nodes.set(op.change.node.id, { ...op.change.node, discoveredBy: op.id });
        if (op.change.link)
            links.set(op.change.link.id, { ...op.change.link, createdBy: op.id });
        if (op.change.patch && nodes.has(op.change.patch.id)) {
            const previous = nodes.get(op.change.patch.id), patch = op.change.patch;
            nodes.set(patch.id, { ...previous, ...patch,
                ...('identity' in patch && (previous.identity || patch.identity) ? { identity: mergeIdentity(previous.identity, patch.identity) } : {}) });
        }
    }
    return { nodes: [...nodes.values()].map(presentDevice), links: [...links.values()] };
}
