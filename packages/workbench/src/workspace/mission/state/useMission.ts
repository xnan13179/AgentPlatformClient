import { useEffect, useState } from 'react';
import { createOperations, projectGraph, validateScope } from '../../../../../domain/mission.mjs';
import type { Session, MissionNode, Operation } from '../model/types';
const key = 'honeyagent.mission.v1';
const fresh = (): Session => ({ id: crypto.randomUUID(), title: '新任务', scope: '', note: '', status: 'draft', completed: 0, operations: [], messages: [] });
function restore() { try {
    const raw = localStorage.getItem(key);
    if (!raw)
        return { sessions: [fresh()], error: '' };
    const sessions = JSON.parse(raw) as Session[];
    if (!Array.isArray(sessions) || !sessions.length || sessions.some(s => !s.id || !Array.isArray(s.operations) || !Array.isArray(s.messages) || !Number.isInteger(s.completed) || s.completed < 0 || s.completed > s.operations.length))
        throw Error();
    return { sessions: sessions.map(s => ({ ...s, status: s.status === 'running' ? 'paused' as const : s.status })), error: '' };
}
catch {
    return { sessions: [fresh()], error: '任务记录读取失败，原数据已保留。' };
} }
export function useMission() {
    const [initial] = useState(restore), [sessions, setSessions] = useState(initial.sessions), [active, setActive] = useState(initial.sessions[0].id), [storageError, setStorageError] = useState(initial.error), [history, setHistory] = useState<number | null>(null), [selected, setSelected] = useState('');
    const session = sessions.find(s => s.id === active) ?? sessions[0];
    useEffect(() => { if (initial.error)
        return; try {
        localStorage.setItem(key, JSON.stringify(sessions));
    }
    catch {
        setStorageError('本机存储失败，最新记录尚未保存。');
    } }, [sessions, initial.error]);
    useEffect(() => { const timer = setInterval(() => setSessions(all => {
        if (!all.some(s => s.status === 'running')) return all;
        return all.map(s => {
            if (s.status !== 'running') return s;
            const op = s.operations[s.completed];
            const completed = Math.min(s.completed + 1, s.operations.length);
            return { ...s, completed, status: completed === s.operations.length ? 'completed' as const : 'running' as const,
                messages: op ? [...s.messages, { id: crypto.randomUUID(), role: 'assistant' as const, text: `模拟智能体 · ${op.title}\n${op.output}\n证据：${op.evidence}` }] : s.messages };
        });
    }), 1200); return () => clearInterval(timer); }, []);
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
    function inspect(op: Operation) { if (op.index >= session.completed)
        return; setHistory(op.index); setSelected(op.nodeId ?? ''); }
    function ask(text: string, target: 'auto' | 'node' = 'auto') {
        if (!text.trim())
            return;
        const context = operation && target !== 'node' ? `${operation.id} · ${operation.title}\n${operation.output}\n证据：${operation.evidence}` : node ? `${node.name} · ${node.ip}\n类型：${node.type}\n服务：${node.services.join('、') || '等待分析'}\n发现记录：${node.discoveredBy}` : `当前范围 ${session.scope}，快照包含 ${graph.nodes.length} 个节点、${graph.links.length} 条连接。`;
        update(s => ({ ...s, messages: [...s.messages, { id: crypto.randomUUID(), role: 'user', text: text.trim() }, { id: crypto.randomUUID(), role: 'assistant', text: context + '\n以上来自合成演示数据，未执行真实探测、漏洞验证或部署。' }] }));
    }
    return { sessions, session, choose, graph, node, operation, cursor, history, selected, setSelected, inspect, latest: () => setHistory(null), ask, storageError,
        create: () => { const s = fresh(); setSessions(all => [s, ...all]); choose(s.id); },
        start: (scope: string, note: string) => { const error = validateScope(scope); if (error)
            return error; update(s => ({ ...s, title: scope + ' · 网络任务', scope, note, status: 'running', operations: createOperations(scope) as Operation[], completed: 0, messages: [{ id: crypto.randomUUID(), role: 'assistant', text: '任务已建立，开始模拟资产发现。' }] })); return ''; },
        toggle: () => update(s => ({ ...s, status: s.status === 'running' ? 'paused' : s.status === 'paused' ? 'running' : s.status })) };
}
