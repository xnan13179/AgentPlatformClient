import { devices } from './assets.mjs';
import { validateScope } from './scope.mjs';
export function createInventory(scope) {
    const error = validateScope(scope);
    if (error)
        throw new Error(error);
    const hostOnly = !scope.includes('/') || scope.endsWith('/32');
    const source = scope.split('/')[0].split('.').map(Number);
    const bits = hostOnly ? 32 : Number(scope.split('/')[1]);
    const address = source.reduce((value, octet) => (value * 256 + octet) >>> 0, 0);
    const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
    const base = (address & mask) >>> 0;
    const capacity = 2 ** (32 - bits);
    const available = hostOnly ? devices.slice(0, 1) : devices.slice(0, Math.min(devices.length, capacity > 2 ? capacity - 2 : capacity));
    const nodes = available.map((d, i) => {
        const numeric = hostOnly ? address : base + (capacity > 2 ? i + 1 : i);
        return { id: d[0], name: d[1], type: d[2], ip: [24, 16, 8, 0].map(shift => (numeric >>> shift) & 255).join('.'), x: 0, y: 0, groupKey: d[4] + ' · ' + d[2], risk: false, honey: false, services: [], source: '合成演示数据' };
    });
    const links = nodes.slice(1).map((node, i) => ({ id: 'link-' + i, source: nodes.find(n => n.id === devices.find(d => d[0] === node.id)?.[3])?.id ?? nodes[1]?.id ?? nodes[0].id, target: node.id, label: '模拟连接', evidence: 'SIM-LINK-' + i }));
    return { nodes, links };
}
