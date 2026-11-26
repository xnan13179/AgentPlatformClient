import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { localAgent } from '../../../platform/agent/local-agent';
import { applyAgentRun } from '../../../../../domain/mission/projection/remote.mjs';
import { applyChatTasks, reconcileCenterRuns } from '../../../platform/agent/chat-tasks.mjs';
import type { Session } from '../model/types';
import type { LocalAgentRun, LocalAgentRequest } from '../../../../../contracts/src/local-agent';

export default function useAgentRuns(sessions: Session[], setSessions: Dispatch<SetStateAction<Session[]>>) {
    const latest = useRef(sessions);
    latest.current = sessions;
    const [error, setError] = useState('');
    const [thinking, setThinking] = useState('');
    const chatBusy = useRef(false);
    const pending = useRef(new Set<string>());
    const removed = useRef(new Set<string>());
    const refreshedFailures = useRef(new Set<string>());
    const merge = (id: string, run: LocalAgentRun) => setSessions(all => removed.current.has(run.id) ? all : all.map(
        session => session.id === id ? applyAgentRun(session, run) as Session : session));

    useEffect(() => {
        let stopped = false;
        try {
            const bridge = localAgent();
            const cached = new Set(latest.current.flatMap(session => session.remote ? [session.remote.runId] : []));
            if (bridge.list) void bridge.list().then(({ runs }) => {
                if (!stopped && Array.isArray(runs)) {
                    const available = new Set(runs.map(run => run.id));
                    for (const id of cached) if (!available.has(id)) removed.current.add(id);
                    setSessions(all => reconcileCenterRuns(all, runs.filter(run => !removed.current.has(run.id)), cached) as Session[]);
                    setError('');
                }
            }).catch(() => { /* Existing local history remains usable when the center is offline or legacy. */ });
        } catch { /* Browser preview may have no desktop transport. */ }
        async function poll() {
            for (const session of latest.current) {
                if (stopped || !session.remote || removed.current.has(session.remote.runId) || pending.current.has(session.id)) continue;
                const settled = ['completed', 'partial', 'cancelled'].includes(session.remote.status);
                // Finished scans are stored without their operation log. Fetch that one run back when the log is empty.
                if (settled && session.operations.length) continue;
                // Reconcile saved failures once on opening, including tasks recovered by the Agent.
                if (session.remote.status === 'failed' && session.operations.length && refreshedFailures.current.has(session.remote.runId)) continue;
                pending.current.add(session.id);
                try {
                    const run = await localAgent().get(session.remote.runId);
                    if (!stopped) {
                        if (run.status === 'failed') refreshedFailures.current.add(run.id);
                        merge(session.id, run); setError('');
                    }
                } catch (err) {
                    if (!stopped && !removed.current.has(session.remote.runId)) setError((err as Error).message);
                } finally { pending.current.delete(session.id); }
            }
        }
        void poll();
        const timer = setInterval(() => { void poll(); }, 1000);
        return () => { stopped = true; clearInterval(timer); };
    }, []);

    return {
        error,
        thinking,
        reportError: (message: string) => setError(message),
        async remove(session: Session) {
            if (!session.remote) return;
            const bridge = localAgent();
            if (!bridge.remove) throw Error('当前客户端不支持同步删除，请更新并重启客户端。');
            const result = await bridge.remove(session.remote.runId);
            if (!result?.deleted || result.id !== session.remote.runId) throw Error('服务端未确认删除，客户端记录已保留。');
            removed.current.add(result.id);
            setError('');
        },
        async start(session: Session, request: LocalAgentRequest) {
            const run = await localAgent().start(request);
            setSessions(all => all.map(item => item.id === session.id ? applyAgentRun({ ...item,
                scope: run.request.scope, note: request.note,
                messages: [{ id: crypto.randomUUID(), role: 'assistant', text: request.mode === 'chat' ? '智能体已连接。可以直接要求扫描指定内网 IP/网段、发现资源或进行采集点主机的安全体检；采集任务会显示在左侧列表。' : '任务已交给所选采集点。实际采集记录将逐步更新到拓扑和日志。' }]
            }, run) as Session : item));
            if (run.relatedRuns?.length) setSessions(all => applyChatTasks(all, session.id, { startedRuns: run.relatedRuns }) as Session[]);
            setError('');
        },
        async command(session: Session, action: 'pause' | 'resume' | 'cancel') {
            if (!session.remote) return;
            try { merge(session.id, await localAgent().command(session.remote.runId, action)); setError(''); }
            catch (err) { setError((err as Error).message); }
        },
        async ask(session: Session, question: string, context = '') {
            if (!session.remote || !question.trim() || chatBusy.current) return;
            const append = (role: 'user' | 'assistant', text: string) => setSessions(all => all.map(
                item => item.id === session.id ? { ...item, messages: [...item.messages, { id: crypto.randomUUID(), role, text }] } : item));
            append('user', question);
            chatBusy.current = true; setThinking(session.id);
            try {
                const turn = await localAgent().chat(session.remote.runId, question, context);
                setSessions(all => applyChatTasks(all, session.id, turn) as Session[]);
                append('assistant', turn.text);
                setError('');
            }
            catch (err) { append('assistant', '暂时无法回答：' + (err as Error).message.replace(/Error invoking remote method '[^']+':\s*(?:Error:\s*)?/, '')); }
            finally { chatBusy.current = false; setThinking(''); }
        }
    };
}
