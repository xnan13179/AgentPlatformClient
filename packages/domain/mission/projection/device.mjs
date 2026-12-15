import { announcedPrinter, cleanNames, displayHost } from './host-label.mjs';
import { deviceCategory } from './device-category.mjs';
// Display defaults do not rewrite the original device evidence.
export function presentDevice(node) {
    if (node.observationState === 'candidate' || node.external || node.id === 'agent-observer' || node.type === '采集器') return node;
    const printer = announcedPrinter(node);
    if (printer) {
        return { ...node, name: printer, type: '打印机', groupKey: '打印机', identity: { os: '', products: [], roles: [], conflict: false, ...(node.identity ?? {}), deviceType: '打印机', model: printer, confidence: node.identity?.confidence === 'identified' ? 'identified' : 'inferred', summary: '打印机 · ' + printer } };
    }
    const sharedComputer = node.type === '打印机' && !node.identity?.model && node.identity?.confidence !== 'identified'
        && (/cups/i.test((node.identity?.products ?? []).join(' '))
            || cleanNames(node).some(name => /^(desktop|destop|laptop|notebook|workstation)[-_]/i.test(name)));
    const fallback = node.type === '未知设备' || node.type === '终端' || sharedComputer;
    const shown = displayHost(node);
    const name = node.name === node.ip ? shown.title : node.name;
    const normalized = {
        ...node, name,
        ...(fallback ? { type: '主机', groupKey: '主机' } : {}),
        ...(fallback && node.identity ? { identity: { ...node.identity, deviceType: '主机', summary: (node.identity.summary ?? '').replace(/^打印机/, '主机').replace('未知设备', '电脑主机').replace('终端', '电脑主机') } } : {}),
    };
    const classification = deviceCategory(normalized);
    const identity = normalized.identity;
    return { ...normalized, type: classification.type, groupKey: classification.category,
        ...(identity ? { identity: { ...identity, deviceType: classification.type, category: classification.category,
            confidence: !identity.category && classification.basis.length ? 'inferred' : identity.confidence,
            conflict: identity.conflict || classification.category === '多系统服务主机',
            basis: classification.basis, summary: identity.category === classification.category ? identity.summary : [classification.category, identity.model,
                identity.os, ...(identity.roles ?? [])].filter(Boolean).join(' · ') } } : {}) };
}
