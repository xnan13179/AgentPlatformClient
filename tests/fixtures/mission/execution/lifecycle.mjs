import { createOperations } from './operations.mjs';
import { stageId } from './stages.mjs';
import { missionSummary } from '../projection/conversation.mjs';
export function startMission(session, scope, note, messageId) {
    const operations = createOperations(scope);
    const firstEnd = operations.findIndex(op => op.stage !== operations[0].stage);
    return { ...session, title: scope + ' · 网络任务', scope, note, status: 'running', awaitingApproval: false, runAll: false,
        executionLimit: firstEnd < 0 ? operations.length : firstEnd, operations, completed: 0,
        messages: [{ id: messageId, role: 'assistant', text: '拓扑构建已开始\n正在整理资产与连接，后续阶段由你选择执行方式。' }] };
}
export function approveStage(session, mode) {
    if (session.status !== 'paused' || !['once', 'stage', 'all'].includes(mode))
        return session;
    const next = session.operations[session.completed];
    if (!next)
        return session;
    let limit = session.completed + 1;
    if (mode === 'stage')
        while (limit < session.operations.length && stageId(session.operations[limit].stage) === stageId(next.stage))
            limit++;
    if (mode === 'all')
        limit = session.operations.length;
    return { ...session, status: 'running', awaitingApproval: false, executionLimit: limit, runAll: mode === 'all' };
}
export function cancelStage(session) {
    return session.status === 'completed' || session.status === 'draft' ? session : { ...session, status: 'paused', awaitingApproval: false, executionLimit: session.completed, runAll: false };
}
export function advanceMission(session, completedAt, messageId) {
    if (session.status !== 'running')
        return session;
    const op = session.operations[session.completed];
    if (!op)
        return { ...session, status: 'completed', awaitingApproval: false };
    // Old saved tasks are also bounded by the current stage.
    let stageEnd = session.completed + 1;
    while (stageEnd < session.operations.length && stageId(session.operations[stageEnd].stage) === stageId(op.stage))
        stageEnd++;
    const limit = session.runAll ? Math.min(session.executionLimit ?? session.operations.length, session.operations.length) : Math.min(session.executionLimit ?? stageEnd, stageEnd);
    if (session.completed >= limit)
        return { ...session, status: 'paused', awaitingApproval: true };
    const completed = session.completed + 1, finished = completed === session.operations.length, stopped = completed >= limit;
    return { ...session, completed, status: finished ? 'completed' : stopped ? 'paused' : 'running', awaitingApproval: !finished && stopped, runAll: !finished && session.runAll,
        operations: session.operations.map(item => item.id === op.id ? { ...item, completedAt } : item),
        messages: finished ? [...session.messages, { id: messageId, role: 'assistant', kind: 'result', text: missionSummary(session.operations, completed) }] : session.messages };
}
