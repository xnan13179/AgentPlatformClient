// Bounded presentation groups. Detailed identities and all source records stay untouched.
export const GROUP_THRESHOLD = 32;
export const PAGE_SIZE = 16;
import { addressRecordSource, addressReview } from './verification.mjs';

const HOSTS = '电脑主机';
const GROUP_TYPES = { '电脑主机': '主机', '服务器': '服务器', '网络设备': '交换机', '打印设备': '打印机',
    '存储设备': 'NAS', '移动设备': '移动设备', '媒体设备': '媒体设备', '监控设备': '摄像头' };
const observer = node => node.type === '采集器' || node.id === 'agent-observer';

function categoryOf(node) {
    const value = node.identity?.category || node.groupKey || node.type || HOSTS;
    if (/交换机|无线\s*AP|网关|防火墙|路由器|网络设备/i.test(value)) return '网络设备';
    if (/打印/.test(value)) return '打印设备';
    if (/^NAS$|存储设备/.test(value)) return '存储设备';
    if (/移动设备|手机|平板|IP电话/.test(value)) return '移动设备';
    if (/媒体设备/.test(value)) return '媒体设备';
    if (/摄像头|监控设备/.test(value)) return '监控设备';
    if (/服务器|Web服务|数据库|缓存服务|搜索服务|容器服务|DNS服务/.test(value)) return '服务器';
    if (/主机|终端|Windows|Linux|Mac|Unix|BSD|未知设备/.test(value)) return HOSTS;
    if (node.type === '数据库' || node.type === '服务器') return '服务器';
    return HOSTS;
}

function hostSystem(node) {
    const value = node.identity?.category || node.groupKey || '';
    if (/多系统|混合/.test(value) || node.identity?.conflict) return '其他主机';
    if (/Windows/i.test(value)) return 'Windows主机';
    if (/Linux/i.test(value)) return 'Linux主机';
    if (/Mac/i.test(value)) return 'Mac主机';
    return '其他主机';
}

function makeGroup(key, members) {
    const clues = members.every(node => node.observationState === 'candidate');
    const category = key.split('/').at(-1);
    const type = clues ? '地址记录' : GROUP_TYPES[category] || '主机';
    return { id: 'group:' + key, name: clues ? addressRecordSource(members[0]) : category,
        ip: clues ? addressReview(members[0]) : category, type, groupKey: key,
        group: key, groupSize: members.length, observationState: clues ? 'candidate' : undefined,
        // A group describes its category, never a random member's OS or model.
        identity: { deviceType: type, category: clues ? '地址记录' : category, model: '', os: '', products: [], roles: [],
            confidence: 'unknown', summary: category, conflict: false },
        risk: members.some(node => node.risk), honey: members.some(node => node.honey),
        services: [], source: '资产分组', x: 0, y: 0 };
}

function bucketsOf(nodes, key) {
    const buckets = new Map();
    for (const node of nodes) {
        const value = key(node);
        if (!buckets.has(value)) buckets.set(value, []);
        buckets.get(value).push(node);
    }
    return [...buckets].sort(([a], [b]) => a.localeCompare(b, 'zh-CN'));
}

export function graphView(nodes, links, { query = '', group = '', page = 0, focusIds = [], pageSize = PAGE_SIZE, overview = true } = {}) {
    const capacity = Math.max(1, Math.min(PAGE_SIZE, Math.floor(pageSize) || PAGE_SIZE));
    const text = query.trim().toLowerCase();
    const matching = nodes.filter(node => !text || [node.name, node.ip, node.type, node.groupKey, node.identity?.category]
        .some(value => value?.toLowerCase().includes(text)));
    // Searching returns actual assets. Ordinary small maps stay directly usable.
    if (!group && (text || nodes.length <= GROUP_THRESHOLD && !overview)) {
        const pages = Math.max(1, Math.ceil(matching.length / capacity));
        const offset = Math.min(Math.max(0, page), pages - 1) * capacity;
        const output = matching.length > GROUP_THRESHOLD ? matching.slice(offset, offset + capacity) : matching;
        const shown = new Set(output.map(node => node.id));
        return { nodes: output, links: links.filter(link => shown.has(link.source) && shown.has(link.target)),
            pages: matching.length > GROUP_THRESHOLD ? pages : 1, total: matching.length, shown: matching.length, grouped: false };
    }
    const groups = bucketsOf(matching, bucketKey);
    const members = group ? matching.filter(node => bucketKey(node) === group.split('/')[0]) : matching;
    const hostGroups = bucketsOf(matching.filter(node => bucketKey(node) === HOSTS), node => HOSTS + '/' + hostSystem(node));
    const hostsLevel = group === HOSTS;
    const selected = hostsLevel ? hostGroups : group ? members.filter(node => !group.includes('/') || hostSystem(node) === group.split('/')[1]) : groups;
    const directories = (group.startsWith(HOSTS) ? hostGroups : groups)
        .filter(([, values]) => values.some(node => !observer(node) && !node.external))
        .map(([id, values]) => ({ id, label: values.every(node => node.observationState === 'candidate')
            ? addressRecordSource(values[0]) : id.split('/').at(-1), size: values.length }));
    const pages = Math.max(1, Math.ceil(selected.length / capacity));
    const offset = Math.min(Math.max(0, page), pages - 1) * capacity;
    const output = [], mapping = new Map();
    if (group && !hostsLevel) {
        for (const node of selected.slice(offset, offset + capacity)) {
            output.push(node); mapping.set(node.id, node.id);
        }
    } else {
        // Keep explicit attack endpoints visible for event routes. Normal overview
        // never pulls a single IP out of its group just because it is focused.
        const attackFocus = !group && matching.some(node => node.external) ? new Set(focusIds.slice(0, 32)) : new Set();
        if (!group) for (const node of matching.filter(node => attackFocus.has(node.id))) {
            output.push(node); mapping.set(node.id, node.id);
        }
        for (const [key, values] of selected.slice(offset, offset + capacity)) {
            const remaining = values.filter(node => !attackFocus.has(node.id));
            if (!remaining.length) continue;
            if (remaining.every(node => observer(node) || node.external)) {
                for (const node of remaining) { output.push(node); mapping.set(node.id, node.id); }
            } else {
                const value = makeGroup(key, remaining);
                output.push(value);
                for (const node of remaining) mapping.set(node.id, value.id);
            }
        }
    }
    const joined = new Map();
    for (const link of links) {
        const source = mapping.get(link.source), target = mapping.get(link.target);
        if (!source || !target || source === target) continue;
        const id = [source, target].sort().join('|');
        if (joined.has(id)) joined.get(id).count++;
        else joined.set(id, { ...link, id, source, target, count: 1 });
    }
    return { nodes: output, links: [...joined.values()], pages, total: matching.length,
        shown: group ? (hostsLevel ? members.length : selected.length) : matching.length,
        directories, grouped: true, group };
}

export function bucketKey(node) {
    return node.observationState === 'candidate' ? addressRecordSource(node) + ' · ' + addressReview(node)
        : observer(node) ? '采集视点' : node.external ? '外部事件端点' : categoryOf(node);
}
export { layoutGraph, layoutAttack, separateProjected, boundsOf } from './layout.mjs';
