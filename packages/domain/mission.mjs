export const stages = [
  { id: 'topology', label: '拓扑构建' },
  { id: 'health', label: '体检分析' }, { id: 'deployment', label: '蜜点部署' },
  { id: 'trace', label: '攻击溯源与归因' },
];
const devices = [
  ['gateway', '边界网关', '网关', 1, 460, 35],
  ['core', '核心交换机', '交换机', 2, 460, 180],
  ['web', '应用服务器', '服务器', 10, 210, 310],
  ['database', '业务数据库', '数据库', 20, 440, 400],
  ['office', '办公终端', '终端', 30, 695, 390],
  ['agent', '采集节点', '代理', 40, 770, 150],
  ['firewall', '应用防火墙', '网关', 50, 215, 90],
  ['auth', '身份服务', '服务器', 60, 30, 475],
  ['files', '文件服务', '服务器', 70, 275, 540],
  ['backup', '备份存储', '数据库', 80, 525, 570],
  ['access', '接入交换机', '交换机', 90, 890, 545],
  ['workstation', '研发终端', '终端', 100, 890, 310],
];
export const stageId = id => id === 'discovery' ? 'topology' : id;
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
  add('topology', '初始化任务范围', '范围 ' + scope + '。读取本地合成资产，不执行网络探测。');
  nodes.forEach(node => add('topology', '发现 ' + node.name, '模拟发现 ' + node.ip + '，登记为' + node.type + '。', { node }, node.id));
  const links = nodes.slice(1).map((node, i) => ({ id: 'link-' + i, source: i === 0 || node.id === 'agent' ? nodes[0].id : nodes[1].id, target: node.id, label: '模拟连接', evidence: 'SIM-LINK-' + i }));
  links.forEach(link => add('topology', '建立连接 ' + link.source + ' → ' + link.target, '根据合成连接记录建立图关系。该关系不是实际观测结果。', { link }, link.target));
  add('topology', '生成拓扑快照', '拓扑包含 ' + nodes.length + ' 个节点、' + links.length + ' 条模拟连接。');
  nodes.forEach(node => {
    const assessment = createAssessment(node);
    add('health', '分析 ' + node.name, assessment.summary, { patch: { id: node.id, services: assessment.services, risk: assessment.findings.some(f => f.severity === 'high') } }, node.id);
    operations.at(-1).assessment = assessment;
  });
  const target = nodes.find(n => n.id === 'web') ?? nodes[0];
  add('deployment', '选择蜜点位置', '模拟选择 ' + target.name + '，生成文件蜜点部署草案。', {}, target.id);
  add('deployment', '检查部署草案', '模拟预检：路径与模板参数可用，尚未执行真实部署。', {}, target.id);
  add('deployment', '模拟布置文件蜜点', '记录诱饵文件 budget-review.xlsx。仅修改本地拓扑标记。', { patch: { id: target.id, honey: true } }, target.id);
  const investigation = createInvestigation(target, nodes);
  add('trace', '汇聚攻击证据', '关联蜜点触发、访问日志与进程样例，建立时间线。', {}, target.id);
  add('trace', '重建攻击链路', '重建入口 → 执行 → 诱饵访问 → 出站通信候选链路，保留各环节的证据缺口。', {}, target.id);
  operations.at(-1).investigation = {...investigation, attribution: null, family: null};
  add('trace', '分析攻击归因', '关联基础设施与行为特征；来源 IP 仅是通信线索，不能据此确认组织或个人。', {}, target.id);
  operations.at(-1).investigation = {...investigation, family: null};
  add('trace', '比对家族特征', '按行为与样本特征归类；缺少样本哈希、配置与代码证据，具体家族暂不归类。', {}, target.id);
  operations.at(-1).investigation = investigation;
  add('trace', '生成溯源与归因结论', investigation.summary, {}, target.id);
  operations.at(-1).investigation = investigation;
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

// All findings are synthetic review candidates, never verified vulnerabilities.
export function createAssessment(node) {
  const high = node.id === 'web' || node.id === 'database';
  const candidate = node.id === 'web'
    ? {title:'管理接口访问控制待复核', description:'合成配置显示管理路由与公共服务共用入口，可能扩大未授权访问面。', recommendation:'隔离管理入口，校验认证与权限，补充访问控制测试。', category:'访问控制 / 潜在漏洞', severity:'high'}
    : node.id === 'database'
    ? {title:'数据库访问边界过宽', description:'合成配置显示数据库允许跨网段访问，未提供认证与加密策略证据。', recommendation:'限制数据库白名单，核查认证、传输加密与账户最小权限。', category:'暴露面 / 配置风险', severity:'high'}
    : node.id === 'gateway'
    ? {title:'管理面隔离策略待确认', description:'管理服务已登记，缺少访问策略与固件版本证据。', recommendation:'核对管理网段限制、固件版本及安全更新。', category:'边界配置', severity:'medium'}
    : {title:'补丁与权限基线缺少证据', description:'仅有服务登记信息，缺少补丁、认证和权限策略采集结果。', recommendation:'补充版本、补丁与权限审计记录，再进行漏洞匹配。', category:'证据缺口', severity:'low'};
  return {nodeId:node.id, asset:node.name, ip:node.ip, severity:high?'high':candidate.severity,
    services:node.id==='web'?['HTTP :80','HTTPS :443']:node.id==='database'?['SQL :5432']:['管理服务 :22'],
    summary:node.name+'：'+candidate.title+'；'+(high?'高风险候选，建议优先复核。':'需要补充配置与版本证据。'),
    findings:[{...candidate, id:'FIND-'+node.id, evidence:'SIM-CONFIG-'+node.id, status:'待验证', verified:false}],
    source:'合成分析样例'};
}
export function createInvestigation(target, nodes = [target]) {
  const entry = nodes.find(node => node.id === 'gateway') ?? target;
  const database = nodes.find(node => node.id === 'database') ?? target;
  const relay = nodes.find(node => node.id === 'agent') ?? target;
  return {source:'合成事件与行为样例', summary:'候选攻击链已重建；组织身份与具体家族证据不足，保留待复核结论。',
    chain:[
      {id:'EV-01', time:'00:00', title:'入口访问', asset:target.ip, sourceNode:entry.id, targetNode:target.id, sourceAddress:'203.0.113.42', detail:'合成 HTTP 访问序列来自 203.0.113.42；访问本身不能证明入侵。', evidence:'SIM-HTTP-01', certainty:'候选环节'},
      {id:'EV-02', time:'+00:12', title:'可疑执行', asset:target.ip, sourceNode:target.id, targetNode:target.id, detail:'合成进程样例出现解释器调用；缺少真实父子进程和命令行证据。', evidence:'SIM-PROC-02', certainty:'候选环节'},
      {id:'EV-03', time:'+00:28', title:'诱饵文件访问', asset:database.ip, sourceNode:target.id, targetNode:database.id, detail:'合成文件事件登记 budget-review.xlsx 被读取，待核对实际主体。', evidence:'SIM-FILE-03', certainty:'候选环节'},
      {id:'EV-04', time:'+00:41', title:'出站通信线索', asset:relay.ip, sourceNode:database.id, targetNode:relay.id, destinationAddress:'198.51.100.27', detail:'合成连接样例指向 198.51.100.27；目的地址不能单独证明 C2。', evidence:'SIM-NET-04', certainty:'待关联'}],
    attribution:{conclusion:'身份未确认', confidence:'证据不足', clues:['来源地址：203.0.113.42','出站地址：198.51.100.27','行为线索：解释器调用、诱饵文件读取'], gaps:['真实访问与进程证据','基础设施关联与时间一致性','可交叉验证的组织特征'], evidence:['SIM-HTTP-01','SIM-PROC-02','SIM-NET-04']},
    family:{conclusion:'具体家族未归类', category:'脚本化执行 / 文件访问行为候选', confidence:'证据不足', traits:['解释器调用模式','文件收集行为候选','出站通信候选'], gaps:['样本哈希与代码特征','配置、协议与加密特征','可追溯的家族规则命中'], evidence:['SIM-PROC-02','SIM-FILE-03']}};
}
export function startMission(session, scope, note, messageId) {
  const operations=createOperations(scope);
  const firstEnd=operations.findIndex(op=>op.stage!==operations[0].stage);
  return {...session,title:scope+' · 网络任务',scope,note,status:'running',awaitingApproval:false,runAll:false,
    executionLimit:firstEnd<0?operations.length:firstEnd,operations,completed:0,
    messages:[{id:messageId,role:'assistant',text:'拓扑构建已开始\n正在整理资产与连接，后续阶段由你选择执行方式。'}]};
}
export function approveStage(session, mode) {
  if (session.status !== 'paused' || !['once','stage','all'].includes(mode)) return session;
  const next = session.operations[session.completed];
  if (!next) return session;
  let limit=session.completed+1;
  if(mode==='stage') while(limit<session.operations.length && stageId(session.operations[limit].stage)===stageId(next.stage)) limit++;
  if(mode==='all') limit=session.operations.length;
  return {...session,status:'running',awaitingApproval:false,executionLimit:limit,runAll:mode==='all'};
}
export function cancelStage(session) {
  return session.status==='completed'||session.status==='draft' ? session : {...session,status:'paused',awaitingApproval:false,executionLimit:session.completed,runAll:false};
}
export function advanceMission(session, completedAt, messageId) {
  if(session.status!=='running') return session;
  const op=session.operations[session.completed];
  if(!op) return {...session,status:'completed',awaitingApproval:false};
  // Old saved tasks are also bounded by the current stage.
  let stageEnd=session.completed+1;
  while(stageEnd<session.operations.length && stageId(session.operations[stageEnd].stage)===stageId(op.stage)) stageEnd++;
  const limit=session.runAll ? Math.min(session.executionLimit ?? session.operations.length,session.operations.length) : Math.min(session.executionLimit ?? stageEnd, stageEnd);
  if(session.completed>=limit) return {...session,status:'paused',awaitingApproval:true};
  const completed=session.completed+1, finished=completed===session.operations.length, stopped=completed>=limit;
  return {...session,completed,status:finished?'completed':stopped?'paused':'running',awaitingApproval:!finished&&stopped,runAll:!finished&&session.runAll,
    operations:session.operations.map(item=>item.id===op.id?{...item,completedAt}:item),
    messages:finished ? [...session.messages,{id:messageId,role:'assistant',kind:'result',text:missionSummary(session.operations, completed)}] : session.messages};
}

export function missionSummary(operations, completed) {
  const done = operations.slice(0, completed);
  const graph = projectGraph(done, done.length - 1);
  const candidates = done.flatMap(op => op.assessment?.findings ?? []);
  const investigation = done.findLast(op => op.investigation)?.investigation;
  return `任务结果摘要\n已整理 ${graph.nodes.length} 个资产、${graph.links.length} 条连接，记录 ${candidates.length} 项待复核建议。\n${investigation?.summary ?? '可在任务详情中查看资产与证据记录。'}\n以上来自合成演示数据，未执行真实探测、漏洞验证或部署。`;
}

// Keep old task records intact; only omit exact legacy execution messages from the conversation view.
export function conversationMessages(session) {
  const executionTexts = new Set(session.operations.map(op => op.title+'\n'+op.output+'\n证据：'+op.evidence));
  return session.messages.filter(message => message.kind === 'result' || message.role !== 'assistant' || !executionTexts.has(message.text));
}
