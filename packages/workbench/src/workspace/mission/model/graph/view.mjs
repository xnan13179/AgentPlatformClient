// Bounded graph projection. All source nodes/links remain untouched.
export const GROUP_THRESHOLD = 32;
export const PAGE_SIZE = 16;
import { addressRecordSource, addressReview } from './verification.mjs';
export function graphView(nodes, links, { query = '', group = '', page = 0, focusIds = [], pageSize = PAGE_SIZE } = {}) {
    const capacity = Math.max(1, Math.min(PAGE_SIZE, Math.floor(pageSize) || PAGE_SIZE));
    const focusSet = new Set(focusIds.slice(0, 32));
    const text = query.trim().toLowerCase();
    const matching = nodes.filter(n => !text || [n.name, n.ip, n.type].some(v => v?.toLowerCase().includes(text)));
    const ids = new Set(matching.map(n => n.id));
    if (nodes.length <= GROUP_THRESHOLD && !group)
        return { nodes: matching, links: links.filter(l => ids.has(l.source) && ids.has(l.target)), pages: 1, total: matching.length, grouped: false };
    const key = n => n.observationState === 'candidate'
        ? addressRecordSource(n) + ' · ' + addressReview(n)
        : n.groupKey ?? (n.external ? '外部事件端点' : n.ip?.split('.').slice(0, 3).join('.') + '.0/24 · ' + n.type);
    const buckets = new Map();
    for (const n of matching) {
        const k = key(n);
        if (!buckets.has(k))
            buckets.set(k, []);
        buckets.get(k).push(n);
    }
    const groups = [...buckets].sort(([a], [b]) => a.localeCompare(b));
    const selected = group ? (buckets.get(group) ?? []) : groups;
    const pages = Math.max(1, Math.ceil(selected.length / capacity));
    const offset = Math.min(Math.max(0, page), pages - 1) * capacity;
    const output = [], mapping = new Map();
    if (group) {
        for (const n of selected.slice(offset, offset + capacity)) {
            output.push(n);
            mapping.set(n.id, n.id);
        }
    }
    else {
        for (const n of matching.filter(n => focusSet.has(n.id))) {
            output.push(n);
            mapping.set(n.id, n.id);
        }
        for (const [k, members] of groups.slice(offset, offset + capacity)) {
            const remaining = members.filter(n => !focusSet.has(n.id));
            if (remaining.length === 1) {
                output.push(remaining[0]);
                mapping.set(remaining[0].id, remaining[0].id);
            }
            else if (remaining.length) {
                const id = 'group:' + k;
                const clues = remaining.every(n => n.observationState === 'candidate');
                output.push({ id, name: clues ? addressRecordSource(remaining[0]) : remaining[0].type + '分组', ip: clues ? addressReview(remaining[0]) : k, type: remaining[0].type, group: k, groupSize: remaining.length, observationState: clues ? 'candidate' : undefined, risk: remaining.some(n => n.risk), honey: remaining.some(n => n.honey), services: [], source: '资产分组', x: 0, y: 0 });
                for (const n of remaining)
                    mapping.set(n.id, id);
            }
        }
    }
    const joined = new Map();
    for (const l of links) {
        const a = mapping.get(l.source), b = mapping.get(l.target);
        if (!a || !b || a === b)
            continue;
        const id = [a, b].sort().join('|');
        if (joined.has(id))
            joined.get(id).count++;
        else
            joined.set(id, { ...l, id, source: a, target: b, count: 1 });
    }
    return { nodes: output, links: [...joined.values()], pages, total: matching.length, grouped: true, group };
}
export { layoutGraph, layoutAttack, separateProjected, boundsOf } from './layout.mjs';
