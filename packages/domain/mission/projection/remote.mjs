import { agentTaskTitle } from './names.mjs';
// Pure adapter: server snapshots produce the same operation stream as local history.
export function applyAgentRun(session, run) {
    if (session.remote?.runId && session.remote.runId !== run.id) return session;
    if (session.remote && session.remote.revision > run.revision) return session;
    const terminal = ['completed', 'partial', 'cancelled', 'failed'].includes(run.status);
    const resultId = 'result-' + run.id;
    const text = run.summary || run.error;
    const existingResult = session.messages.some(message => message.id === resultId);
    const messages = terminal && text
        ? existingResult ? session.messages.map(message => message.id === resultId ? { ...message, text } : message)
            : [...session.messages, { id: resultId, role: 'assistant', kind: 'result', text }]
        : session.messages;
    const executedTools = (run.plan?.steps || []).map(step => ({
        tool: step.tool,
        status: run.stepResults?.[step.id]?.status || 'pending',
    }));
    return { ...session, title: agentTaskTitle(run), status: terminal ? 'completed' : run.status, completed: run.operations.length,
        operations: run.operations, messages, awaitingApproval: false, runAll: false,
        remote: { runId: run.id, revision: run.revision, status: run.status, processed: run.processed,
            total: run.total, analyze: run.request.analyze, error: run.error || '', retryable: run.retryable === true,
            waitingReason: run.waitingReason,
            interaction: run.interaction, agentState: run.agentState,
            mode: run.request.mode, external: run.request.external, hostname: run.request.hostname,
            scheme: run.request.scheme, urlPort: run.request.urlPort, selectedTools: run.request.selectedTools,
            executedTools,
            phase: run.phase, progress: run.progress, discoveryReport: run.discoveryReport, agentId: run.agentId, siteId: run.siteId, siteName: run.siteName, dispatchState: run.dispatchState } };
}
