// Pure adapter: server snapshots produce the same operation stream as local history.
export function applyAgentRun(session, run) {
    if (session.remote?.runId && session.remote.runId !== run.id) return session;
    if (session.remote && session.remote.revision > run.revision) return session;
    const terminal = ['completed', 'partial', 'cancelled', 'failed'].includes(run.status);
    const resultId = 'result-' + run.id;
    const text = run.summary || run.error;
    const messages = terminal && text && !session.messages.some(message => message.id === resultId)
        ? [...session.messages, { id: resultId, role: 'assistant', kind: 'result', text }]
        : session.messages;
    return { ...session, status: terminal ? 'completed' : run.status, completed: run.operations.length,
        operations: run.operations, messages, awaitingApproval: false, runAll: false,
        remote: { runId: run.id, revision: run.revision, status: run.status, processed: run.processed,
            total: run.total, analyze: run.request.analyze, error: run.error || '' } };
}
