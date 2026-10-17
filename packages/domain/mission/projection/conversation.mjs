import { projectGraph } from './graph.mjs';
export function missionSummary(operations, completed) {
    const done = operations.slice(0, completed);
    const graph = projectGraph(done, done.length - 1);
    const candidates = done.flatMap(op => op.assessment?.findings ?? []);
    const investigation = done.findLast(op => op.investigation)?.investigation;
    return `任务结果摘要\n已整理 ${graph.nodes.length} 个资产、${graph.links.length} 条连接，记录 ${candidates.length} 项待复核建议。\n${investigation?.summary ?? '可在任务详情中查看资产与证据记录。'}\n以上来自合成演示数据，未执行真实探测、漏洞验证或部署。`;
}
// Keep old task records intact; only omit exact legacy execution messages from the conversation view.
export function conversationMessages(session) {
    const executionTexts = new Set(session.operations.map(op => op.title + '\n' + op.output + '\n证据：' + op.evidence));
    return session.messages.filter(message => message.kind === 'result' || message.role !== 'assistant' || !executionTexts.has(message.text));
}
