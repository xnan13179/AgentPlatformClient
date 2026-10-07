export const stages = [
  { id: 'discovery', label: '资产发现' }, { id: 'topology', label: '拓扑构建' },
  { id: 'health', label: '体检分析' }, { id: 'deployment', label: '蜜点部署' },
  { id: 'trace', label: '研判溯源' },
];
const devices = [
  ['gateway', '边界网关', '网关', 1, 460, 95],
  ['core', '核心交换机', '交换机', 2, 460, 225],
  ['web', '应用服务器', '服务器', 10, 225, 375],
  ['database', '数据库', '数据库', 20, 460, 430],
  ['office', '办公终端', '终端', 30, 690, 375],
  ['agent', '采集节点', '代理', 40, 740, 185],
];
export function validateScope(value) {
  const text = value.trim();
  const parts = text.split('/');
  if (parts.length > 2 || !/^\d{1,3}(\.\d{1,3}){3}$/.test(parts[0]) || parts[0].split('.').some(n => Number(n) > 255))
    return '请输入 IPv4 主机地址或网段，例如 192.0.2.0/24';
  if (parts.length === 2 && (!/^\d{1,2}$/.test(parts[1]) || Number(parts[1]) > 32)) return '网段前缀应在 0–32 之间';
  return '';
}
export function createOperations(scope) {
  if (validateScope(scope)) throw new Error(validateScope(scope));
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
    return { id: d[0], name: d[1], type: d[2], ip: [24,16,8,0].map(shift => (numeric >>> shift) & 255).join('.'), x: d[4], y: d[5], risk: false, honey: false, services: [], source: '合成演示数据' };
  });
  const operations = [];
  const add = (stage, title, output, change = {}, nodeId) => operations.push({ id: 'op-' + String(operations.length + 1).padStart(3, '0'), index: operations.length, stage, title, output, change, nodeId, evidence: 'SIM-' + String(operations.length + 1).padStart(3, '0'), source: '本地模拟 · 非工具验证' });
  add('discovery', '初始化任务范围', '范围 ' + scope + '。读取本地合成资产，不执行网络探测。');
  nodes.forEach(node => add('discovery', '发现 ' + node.name, '模拟发现 ' + node.ip + '，登记为' + node.type + '。', { node }, node.id));
  const links = nodes.slice(1).map((node, i) => ({ id: 'link-' + i, source: i === 0 || node.id === 'agent' ? nodes[0].id : nodes[1].id, target: node.id, label: '模拟连接', evidence: 'SIM-LINK-' + i }));
  links.forEach(link => add('topology', '建立连接 ' + link.source + ' → ' + link.target, '根据合成连接记录建立图关系。该关系不是实际观测结果。', { link }, link.target));
  add('topology', '生成拓扑快照', '拓扑包含 ' + nodes.length + ' 个节点、' + links.length + ' 条模拟连接。');
  nodes.forEach(node => add('health', '分析 ' + node.name, node.id === 'web' ? '模拟输出：应用服务暴露面需复核；未验证漏洞。' : '模拟输出：完成资产配置检查，实际状态待采集。', { patch: { id: node.id, services: node.id === 'web' ? ['HTTP :80', 'HTTPS :443'] : node.id === 'database' ? ['SQL :5432'] : ['管理服务 :22'], risk: node.id === 'web' } }, node.id));
  const target = nodes.find(n => n.id === 'web') ?? nodes[0];
  add('deployment', '选择蜜点位置', '模拟选择 ' + target.name + '，生成文件蜜点部署草案。', {}, target.id);
  add('deployment', '检查部署草案', '模拟预检：路径与模板参数可用，尚未执行真实部署。', {}, target.id);
  add('deployment', '模拟布置文件蜜点', '记录诱饵文件 budget-review.xlsx。仅修改本地拓扑标记。', { patch: { id: target.id, honey: true } }, target.id);
  add('trace', '接收蜜点触发事件', '合成事件：203.0.113.42 访问诱饵文件，登记模拟证据。', {}, target.id);
  add('trace', '关联访问路径', '关联模拟访问记录与目标资产；来源身份和攻击意图未确认。', {}, target.id);
  add('trace', '生成研判报告', '完成演示任务。证据来自合成样例，风险与归因结论均需真实观测复核。');
  return operations;
}
export function projectGraph(operations, cursor) {
  const nodes = new Map(), links = new Map();
  for (const op of operations.slice(0, cursor + 1)) {
    if (op.change.node) nodes.set(op.change.node.id, { ...op.change.node, discoveredBy: op.id });
    if (op.change.link) links.set(op.change.link.id, { ...op.change.link, createdBy: op.id });
    if (op.change.patch && nodes.has(op.change.patch.id)) nodes.set(op.change.patch.id, { ...nodes.get(op.change.patch.id), ...op.change.patch });
  }
  return { nodes: [...nodes.values()], links: [...links.values()] };
}
