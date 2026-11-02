import { useEffect, useState } from 'react';
import { startMission, projectGraph, validateScope, approveStage, cancelStage, advanceMission, stages, stageId } from '../../../../../domain/mission.mjs';
import type { Session, MissionNode, Operation } from '../model/types';
import { freshMission, restoreMissions, saveMissions } from '../../../platform/storage/mission-storage.mjs';
import { missionContext } from '../../../../../domain/mission/projection/context.mjs';
import useAgentRuns from './useAgentRuns';
import type { LocalAgentRequest } from '../../../../../contracts/src/local-agent';
const fresh = () => freshMission(crypto.randomUUID());
const restore = () => restoreMissions(localStorage, () => crypto.randomUUID());
export function useMission() {
    const [initial] = useState(restore), [sessions, setSessions] = useState(initial.sessions), [active, setActive] = useState(initial.sessions[0].id), [storageError, setStorageError] = useState(initial.error), [history, setHistory] = useState<number | null>(null), [selected, setSelected] = useState('');
    const session = sessions.find(s => s.id === active) ?? sessions[0];
    const agent = useAgentRuns(sessions, setSessions);
    useEffect(() => { const error = saveMissions(localStorage, sessions, initial.error); if (error)
        setStorageError(error); }, [sessions, initial.error]);
    useEffect(() => {
        const timer = setInterval(() => setSessions(all => {
            if (!all.some(s => !s.remote && s.status === 'running'))
                return all;
            return all.map(s => s.remote ? s : advanceMission(s, new Date().toISOString(), crypto.randomUUID()) as Session);
        }), 1200);
        return () => clearInterval(timer);
    }, []);
    function update(fn: (s: Session) => Session) { setSessions(all => all.map(s => s.id === active ? fn(s) : s)); }
    function choose(id: string) { setActive(id); setHistory(null); setSelected(''); }
    const cursor = history === null ? session.completed - 1 : Math.min(history, session.completed - 1);
    const graph = projectGraph(session.operations, cursor) as {
        nodes: MissionNode[];
        links: {
            id: string;
            source: string;
            target: string;
            createdBy?: string;
            evidence: string;
        }[];
    };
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
        const context = missionContext({ session, graph, node, operation, target });
        update(s => ({ ...s, messages: [...s.messages, { id: crypto.randomUUID(), role: 'user', text: text.trim() }, { id: crypto.randomUUID(), role: 'assistant', text: context + '\n以上来自合成演示数据，未执行真实探测、漏洞验证或部署。' }] }));
    }
    return { sessions, session, choose, graph, node, operation, cursor, history, selected, setSelected, inspect, latest: () => setHistory(null), ask, storageError,
        agentError: agent.error,
        agentThinking: agent.thinking === session.id,
        startHealth: async () => {
            const next = fresh();
            setSessions(all => [next, ...all]); choose(next.id);
            try { await agent.start(next, { requestId: crypto.randomUUID(), scope: '127.0.0.1', note: '从智能体对话启动本机只读体检', mode: 'local', ports: [443], timeout: .5, approved: false, analyze: true }); }
            catch (err) { agent.reportError((err as Error).message); }
        },
        stopAgent: () => { void agent.command(session, 'cancel'); },
        stage: stages.find(stage => stage.id === stageId(session.operations[session.completed]?.stage)),
        authorize: (mode: 'once' | 'stage' | 'all') => update(s => approveStage(s, mode) as Session),
        cancel: () => update(s => cancelStage(s) as Session),
        remove: (id: string) => {
            const remaining = sessions.filter(s => s.id !== id);
            if (remaining.length === sessions.length)
                return;
            const next = remaining.length ? remaining : [fresh()];
            setSessions(next);
            if (active === id)
                choose(next[0].id);
        },
        create: () => { const s = fresh(); setSessions(all => [s, ...all]); choose(s.id); },
        start: async (scope: string, note: string, options?: Omit<LocalAgentRequest, 'scope' | 'note' | 'requestId'>) => {
            if (options) {
                try { await agent.start(session, { ...options, scope, note, requestId: crypto.randomUUID() }); return ''; }
                catch (err) { return (err as Error).message; }
            }
            const error = validateScope(scope);
            if (error)
                return error;
            update(s => startMission(s, scope, note, crypto.randomUUID()) as Session);
            return '';
        },
        toggle: () => {
            if (session.remote) { void agent.command(session, session.remote.status === 'running' ? 'pause' : 'resume'); return; }
            update(s => ({ ...s, runAll: false, status: s.status === 'running' ? 'paused' : s.status, awaitingApproval: s.status !== 'completed' && s.status !== 'draft' }));
        } };
}
