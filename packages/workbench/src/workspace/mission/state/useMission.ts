import { useEffect, useMemo, useRef, useState } from 'react';
import { projectGraph } from '../../../../../domain/mission.mjs';
import type { Session, MissionNode, Operation } from '../model/types';
import { freshMission, restoreMissions, saveMissions } from '../../../platform/storage/mission-storage.mjs';
import useAgentRuns from './useAgentRuns';
import type { LocalAgentRequest } from '../../../../../contracts/src/local-agent';
const fresh = () => freshMission(crypto.randomUUID());
const restore = () => restoreMissions(localStorage, () => crypto.randomUUID());
export function useMission() {
    const [initial] = useState(restore), [sessions, setSessions] = useState(initial.sessions), [active, setActive] = useState(initial.sessions[0].id), [storageError, setStorageError] = useState(initial.error), [history, setHistory] = useState<number | null>(null), [selected, setSelected] = useState('');
    const session = sessions.find(s => s.id === active) ?? sessions[0];
    const agent = useAgentRuns(sessions, setSessions);
    const storageSessions = useRef(sessions);
    storageSessions.current = sessions;
    useEffect(() => {
        const timer = window.setTimeout(() => setStorageError(saveMissions(localStorage, sessions, initial.error)), 160);
        return () => window.clearTimeout(timer);
    }, [sessions, initial.error]);
    useEffect(() => {
        const flush = () => { saveMissions(localStorage, storageSessions.current, initial.error); };
        window.addEventListener('pagehide', flush);
        return () => { window.removeEventListener('pagehide', flush); flush(); };
    }, [initial.error]);
    function choose(id: string) { setActive(id); setHistory(null); setSelected(''); }
    const cursor = history === null ? session.completed - 1 : Math.min(history, session.completed - 1);
    const graph = useMemo(() => projectGraph(session.operations, cursor) as {
        nodes: MissionNode[];
        links: {
            id: string;
            source: string;
            target: string;
            createdBy?: string;
            evidence: string;
        }[];
    }, [session.operations, cursor]);
    const visibleOperations = useMemo(() => session.operations.slice(0, cursor + 1), [session.operations, cursor]);
    const node = graph.nodes.find(n => n.id === selected), operation = history === null ? undefined : session.operations[cursor];
    function inspect(op: Operation) {
        if (op.index >= session.completed)
            return;
        setHistory(op.index);
        setSelected(op.nodeId ?? '');
    }
    function ask(text: string, target: 'auto' | 'node' = 'auto') {
        if (!text.trim())
            return;
        if (session.remote) {
            const focus = node ? `\n当前选中资产 ID: ${node.id}，地址: ${node.ip}` : operation ? `\n当前历史操作 ID: ${operation.id}` : '';
            void agent.ask(session, text, focus); return;
        }
        agent.reportError('该历史记录没有关联 Agent，请新建真实采集任务后提问。');
    }
    return { sessions, session, choose, graph, visibleOperations, node, operation, cursor, history, selected, setSelected, inspect, latest: () => setHistory(null), ask, storageError,
        agentError: agent.error,
        agentThinking: agent.thinking.has(session.id),
        answerInput: (answer: string) => agent.respond(session, answer),
        startHealth: async () => {
            const next = fresh();
            setSessions(all => [next, ...all]); choose(next.id);
            try { await agent.start(next, { requestId: crypto.randomUUID(), scope: '127.0.0.1', note: '从智能体对话启动采集点本机只读体检', mode: 'local', ports: [443], timeout: .5, approved: false, analyze: true, agentIds: session.remote?.agentId ? [session.remote.agentId] : undefined }); }
            catch (err) { agent.reportError((err as Error).message); }
        },
        rerunTools: async (tools: string[], options?: { targetIp?: string; targetPorts?: number[]; note?: string }) => {
            if (!session.remote || !tools.length) return '请选择至少一个可执行功能';
            const remote = session.remote;
            const localMode = remote.mode === 'local';
            const scope = localMode ? '127.0.0.1' : (options?.targetIp || session.scope);
            const ports = !localMode && options?.targetPorts?.length ? options.targetPorts : undefined;
            const next = fresh();
            setSessions(all => [next, ...all]); choose(next.id);
            try {
                await agent.start(next, {
                    requestId: crypto.randomUUID(),
                    mode: localMode ? 'local' : 'network',
                    scope,
                    note: options?.note || `用户自选重新执行 ${tools.length} 项功能`,
                    approved: !localMode,
                    analyze: true,
                    extended: localMode,
                    ...(ports ? { ports } : {}),
                    ...(remote.external ? { external: true } : {}),
                    ...(remote.hostname && !options?.targetIp ? { hostname: remote.hostname } : {}),
                    ...(remote.scheme && !options?.targetIp ? { scheme: remote.scheme } : {}),
                    ...(remote.urlPort && !options?.targetIp ? { urlPort: remote.urlPort } : {}),
                    ...(remote.agentId ? { agentIds: [remote.agentId] } : {}),
                    selectedTools: tools,
                });
                return '';
            } catch (err) {
                const message = (err as Error).message;
                agent.reportError(message);
                return message;
            }
        },
        stopAgent: () => { void agent.command(session, 'cancel'); },
        remove: async (id: string) => {
            const target = sessions.find(s => s.id === id);
            if (!target) return;
            await agent.remove(target);
            setSessions(all => {
                const remaining = all.filter(s => s.id !== id);
                return remaining.length ? remaining : [fresh()];
            });
            if (active === id) { setActive(''); setHistory(null); setSelected(''); }
        },
        create: () => { const s = fresh(); setSessions(all => [s, ...all]); choose(s.id); },
        start: async (scope: string, note: string, options?: Omit<LocalAgentRequest, 'scope' | 'note' | 'requestId'>) => {
            if (options) {
                try { await agent.start(session, { ...options, scope, note, requestId: crypto.randomUUID() }); return ''; }
                catch (err) { return (err as Error).message; }
            }
            return '请连接 Agent 并指定真实采集方式。';
        },
        toggle: () => {
            if (session.remote) { void agent.command(session, session.remote.status === 'running' ? 'pause' : 'resume'); return; }
            agent.reportError('该历史记录没有关联 Agent，不能继续执行。');
        } };
}
