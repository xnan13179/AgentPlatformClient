import { projectGraph } from './graph.mjs';
export function missionSummary(operations, completed) {
    const done = operations.slice(0, completed);
    const graph = projectGraph(done, done.length - 1);
    const candidates = done.flatMap(op => op.assessment?.findings ?? []);
    const investigation = done.findLast(op => op.investigation)?.investigation;
    const resources = graph.nodes.filter(node => node.type !== '采集器' && node.ip !== 'Agent' && !node.external);
    const clues = resources.filter(node => node.observationState === 'candidate');
    const reviewed = clues.filter(node => node.verification?.state === 'no_response').length;
    const limited = clues.filter(node => node.verification?.state === 'limited').length;
    const missing = clues.length - reviewed - limited;
    const review = clues.length ? `\n线索复核：${reviewed} 条复核无响应、${limited} 条复核受限、${missing} 条缺少复核记录。无响应不能判定设备离线或不存在。` : '';
    return `任务结果摘要\n已记录 ${resources.length - clues.length} 个观测资源、${clues.length} 条未证实在线的地址记录、${graph.links.length} 条观测关系，记录 ${candidates.length} 项待复核建议。${review}\n${investigation?.summary ?? '可在任务详情中查看资产与证据记录。'}\n结论以已有采集证据为准；未执行的检查不作通过判断。`;
}
// Keep old task records intact; only omit exact legacy execution messages from the conversation view.
export function conversationMessages(session) {
    const executionTexts = new Set(session.operations.map(op => op.title + '\n' + op.output + '\n证据：' + op.evidence));
    return session.messages.filter(message => message.kind === 'result' || message.role !== 'assistant' || !executionTexts.has(message.text));
}
