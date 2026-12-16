import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { localAgent } from '../../../platform/agent/local-agent';
import { applyAgentRun } from '../../../../../domain/mission/projection/remote.mjs';
import { applyChatTasks, reconcileCenterRuns } from '../../../platform/agent/chat-tasks.mjs';
import type { Session } from '../model/types';
import type { LocalAgentRun, LocalAgentRequest } from '../../../../../contracts/src/local-agent';

function mergeSnapshot(session: Session, run: LocalAgentRun): Session {
    const remote = session.remote;
    if (remote && (remote.runId !== run.id || remote.revision > run.revision)) return session;
    const terminal = ['completed', 'partial', 'cancelled', 'failed'].includes(run.status);
    if (remote?.revision === run.revision && remote.waitingReason === run.waitingReason
        && remote.status === run.status && session.completed === run.operations.length
        && session.status === (terminal ? 'completed' : run.status)) return session;
    // Agent operations are append-only. Metadata-only updates must not invalidate the
    // whole graph, analysis and timeline by replacing an unchanged operation array.
    const previous = session.operations, incoming = run.operations;
    const sameOperations = !!remote && previous.length === incoming.length
        && previous.every((operation, index) => operation.id === incoming[index].id);
    return applyAgentRun(session, sameOperations ? { ...run, operations: previous } : run) as Session;
}

export default function useAgentRuns(sessions: Session[], setSessions: Dispatch<SetStateAction<Session[]>>) {
    const latest = useRef(sessions);
    latest.current = sessions;
    const [error, setError] = useState('');
    const [thinking, setThinking] = useState(new Set<string>());
    const chatBusy = useRef(new Set<string>());
    function beginChat(id: string) { chatBusy.current.add(id); setThinking(current => new Set(current).add(id)); }
    function endChat(id: string) { chatBusy.current.delete(id); setThinking(current => { const next = new Set(current); next.delete(id); return next; }); }
    const pending = useRef(new Set<string>());
    const removed = useRef(new Set<string>());
    const refreshedFailures = useRef(new Set<string>());
    const queuedSnapshots = useRef(new Map<string, LocalAgentRun>());
    const mergeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const merge = (id: string, run: LocalAgentRun) => {
        const queued = queuedSnapshots.current.get(id);
        if (removed.current.has(run.id) || queued && queued.revision > run.revision) return;
        queuedSnapshots.current.set(id, run);
        if (mergeTimer.current !== undefined) return;
        // Poll responses from several conversations share one state update per frame.
        mergeTimer.current = setTimeout(() => {
            mergeTimer.current = undefined;
            const updates = queuedSnapshots.current;
            queuedSnapshots.current = new Map();
            setSessions(all => {
                let changed = false;
                const next = all.map(session => {
                    const snapshot = updates.get(session.id);
                    if (!snapshot || removed.current.has(snapshot.id)) return session;
                    const value = mergeSnapshot(session, snapshot);
                    changed ||= value !== session;
                    return value;
                });
                return changed ? next : all;
            });
        }, 16);
    };
    async function respond(session: Session, answer: string) {
        const interaction = session.remote?.interaction;
        if (session.remote?.status !== 'paused' || !interaction || interaction.answer) throw Error('当前没有待回答的问题');
        if (chatBusy.current.has(session.id)) throw Error('当前会话正在提交，请稍候');
        const bridge = localAgent();
        if (!bridge.input) throw Error('请更新并重启客户端后继续');
        beginChat(session.id);
        try {
            const run = await bridge.input(session.remote.runId, interaction.id, answer);
            setSessions(all => all.map(item => {
                if (item.id !== session.id || removed.current.has(run.id)) return item;
                const next = applyAgentRun(item, run) as Session;
                const additions: Session['messages'] = [
                    { id: 'question-' + interaction.id, role: 'assistant', text: interaction.question },
                    { id: 'answer-' + interaction.id, role: 'user', text: answer.trim() }
                ];
                if (run.interaction?.response) additions.push({ id: 'response-' + interaction.id, role: 'assistant', text: run.interaction.response });
                return { ...next, messages: [...next.messages, ...additions.filter(message => !next.messages.some(saved => saved.id === message.id))] };
            }));
            if (run.relatedRuns?.length) setSessions(all => applyChatTasks(all, session.id, { startedRuns: run.relatedRuns }) as Session[]);
            setError('');
        } finally { endChat(session.id); }
    }

    useEffect(() => {
        let stopped = false;
        let listTimer: ReturnType<typeof setInterval> | undefined;
        try {
            const bridge = localAgent();
            const cached = new Set(latest.current.flatMap(session => session.remote ? [session.remote.runId] : []));
            // Tasks can also be created outside this window (another client, API, agent chat).
            // Re-list periodically so the rail reflects the center instead of only the first load.
            const refreshList = () => {
                if (!bridge.list) return;
                void bridge.list().then(({ runs }) => {
                    if (!stopped && Array.isArray(runs)) {
                        const available = new Set(runs.map(run => run.id));
                        for (const id of cached) if (!available.has(id)) removed.current.add(id);
                        setSessions(all => reconcileCenterRuns(all, runs.filter(run => !removed.current.has(run.id)), cached) as Session[]);
                        setError('');
                    }
                }).catch(() => { /* Existing local history remains usable when the center is offline or legacy. */ });
            };
            refreshList();
            listTimer = setInterval(refreshList, 10000);
        } catch { /* Browser preview may have no desktop transport. */ }
        async function poll() {
            await Promise.all(latest.current.map(async session => {
                if (stopped || !session.remote || removed.current.has(session.remote.runId) || pending.current.has(session.id)) return;
                const settled = ['completed', 'partial', 'cancelled'].includes(session.remote.status);
                // Finished scans are stored without their operation log. Fetch that one run back when the log is empty.
                if (settled && session.operations.length) return;
                // Reconcile saved failures once on opening, including tasks recovered by the Agent.
                if (session.remote.status === 'failed' && session.operations.length && refreshedFailures.current.has(session.remote.runId)) return;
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
            }));
        }
        void poll();
        const timer = setInterval(() => { void poll(); }, 1000);
        return () => {
            stopped = true; clearInterval(timer);
            if (listTimer !== undefined) clearInterval(listTimer);
            if (mergeTimer.current !== undefined) clearTimeout(mergeTimer.current);
            mergeTimer.current = undefined; queuedSnapshots.current.clear();
        };
    }, []);

    return {
        error,
        thinking,
        respond,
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
            if (!session.remote || !question.trim() || chatBusy.current.has(session.id)) return;
            const append = (role: 'user' | 'assistant', text: string) => setSessions(all => all.map(
                item => item.id === session.id ? { ...item, messages: [...item.messages, { id: crypto.randomUUID(), role, text }] } : item));
            append('user', question);
            beginChat(session.id);
            try {
                const turn = await localAgent().chat(session.remote.runId, question, context);
                setSessions(all => applyChatTasks(all, session.id, turn) as Session[]);
                append('assistant', turn.text);
                setError('');
            }
            catch (err) { append('assistant', '暂时无法回答：' + (err as Error).message.replace(/Error invoking remote method '[^']+':\s*(?:Error:\s*)?/, '')); }
            finally { endChat(session.id); }
        }
    };
}
