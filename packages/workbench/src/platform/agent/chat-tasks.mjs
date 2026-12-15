import { applyAgentRun } from '../../../../domain/mission/projection/remote.mjs';
import { freshMission } from '../storage/mission-storage.mjs';

// Reconcile a chat turn without replacing its conversation or duplicating background tasks.
export function applyChatTasks(sessions, sessionId, turn) {
    const origin = sessions.find(session => session.id === sessionId);
    if (!origin?.remote) return sessions;
    let next = sessions.map(session => session.id === sessionId && turn.run
        ? applyAgentRun(session, turn.run) : session);
    for (const run of turn.startedRuns || []) {
        if (run.parentRunId !== origin.remote.runId) continue;
        const existing = next.find(session => session.remote?.runId === run.id);
        if (existing) {
            next = next.map(session => session === existing ? applyAgentRun(session, run) : session);
        } else {
            const child = { ...freshMission('agent-' + run.id), scope: run.request.scope,
                note: run.request.note, messages: [{ id: 'dispatch-' + run.id, role: 'assistant',
                    text: '由智能体对话发起，实际工具记录将更新到拓扑、执行时序和报告。' }] };
            next = [applyAgentRun(child, run), ...next];
        }
    }
    return next;
}

export function reconcileCenterRuns(sessions, runs, knownRunIds) {
    const available = new Set(runs.map(run => run.id));
    // Only prune cached tasks after a successful full listing; keep drafts and newly submitted work.
    let next = sessions.filter(session => !session.remote || available.has(session.remote.runId)
        || knownRunIds && !knownRunIds.has(session.remote.runId));
    for (const run of runs) {
        const existing = next.find(session => session.remote?.runId === run.id);
        if (existing) {
            next = next.map(session => session === existing ? applyAgentRun(session, run) : session);
        } else {
            const messages = (run.conversation || []).filter(item => ['user', 'assistant'].includes(item.role))
                .map((item, i) => ({ id: run.id + '-history-' + i, role: item.role, text: item.content }));
            const session = { ...freshMission('center-' + run.id),
                scope: run.request.scope, note: run.request.note || '', messages };
            next = [applyAgentRun(session, run), ...next];
        }
    }
    return next.length ? next : [freshMission('draft')];
}
