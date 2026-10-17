import { createInventory } from '../inventory/create-inventory.mjs';
import { createAssessment } from '../assessment/create-assessment.mjs';
import { createHoneyDeployment } from '../deployment/create-honey-deployment.mjs';
import { createInvestigation } from '../investigation/index.mjs';
export function createOperations(scope) {
    const { nodes, links } = createInventory(scope);
    const operations = [];
    const add = (stage, title, output, change = {}, nodeId) => operations.push({ id: 'op-' + String(operations.length + 1).padStart(3, '0'), index: operations.length, stage, title, output, change, nodeId, evidence: 'SIM-' + String(operations.length + 1).padStart(3, '0'), source: '本地模拟 · 非工具验证' });
    add('topology', '初始化任务范围', '范围 ' + scope + '。读取本地合成资产，不执行网络探测。');
    nodes.forEach(node => add('topology', '发现 ' + node.name, '模拟发现 ' + node.ip + '，登记为' + node.type + '。', { node }, node.id));
    links.forEach(link => add('topology', '建立连接 ' + link.source + ' → ' + link.target, '根据合成连接记录建立图关系。该关系不是实际观测结果。', { link }, link.target));
    add('topology', '生成拓扑快照', '拓扑包含 ' + nodes.length + ' 个节点、' + links.length + ' 条模拟连接。');
    nodes.forEach(node => {
        const assessment = createAssessment(node);
        add('health', '分析 ' + node.name, assessment.summary, { patch: { id: node.id, services: assessment.services, risk: assessment.findings.some(f => f.severity === 'high') } }, node.id);
        operations.at(-1).assessment = assessment;
    });
    const target = nodes.find(n => n.id === 'web') ?? nodes[0];
    const honeyTargets = [target, ...nodes.filter(n => n.id === 'files' && n.id !== target.id)];
    for (const honeyTarget of honeyTargets) {
        const deployment = createHoneyDeployment(honeyTarget);
        add('deployment', '选择蜜点位置', '模拟选择 ' + honeyTarget.name + '，生成文件蜜点部署草案。', {}, honeyTarget.id);
        add('deployment', '检查部署草案', '模拟预检：路径与模板参数可用，尚未执行真实部署。', {}, honeyTarget.id);
        add('deployment', '模拟布置文件蜜点', '记录诱饵文件 ' + deployment.file + '。仅修改本地拓扑标记。', { patch: { id: honeyTarget.id, honey: true } }, honeyTarget.id);
        operations.at(-1).deployment = deployment;
    }
    const investigation = createInvestigation(target, nodes);
    add('trace', '汇聚攻击证据', '关联蜜点触发、访问日志与进程样例，建立时间线。', {}, target.id);
    add('trace', '重建攻击链路', '重建入口 → 执行 → 诱饵访问 → 出站通信候选链路，保留各环节的证据缺口。', {}, target.id);
    operations.at(-1).investigation = investigationStage(investigation, false, false);
    add('trace', '分析攻击归因', '关联基础设施与行为特征；来源 IP 仅是通信线索，不能据此确认组织或个人。', {}, target.id);
    operations.at(-1).investigation = investigationStage(investigation, true, false);
    add('trace', '比对家族特征', '按行为与样本特征归类；缺少样本哈希、配置与代码证据，具体家族暂不归类。', {}, target.id);
    operations.at(-1).investigation = investigation;
    add('trace', '生成溯源与归因结论', investigation.summary, {}, target.id);
    operations.at(-1).investigation = investigation;
    return operations;
}
function investigationStage(value, attribution, family) {
    const stage = item => ({ ...item, attribution: attribution ? item.attribution : null, family: family ? item.family : null });
    return { ...stage(value), incidents: value.incidents?.map(stage) };
}
