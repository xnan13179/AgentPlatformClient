import { useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquare, ArrowLeft, PanelRightOpen, Maximize2, Minimize2, List, Focus, Layers } from 'lucide-react';
import { useMission } from './state/useMission';
import { GraphScene as Graph } from './ui/graph';
import { Inspector, type InspectorTab } from './ui/inspector';
import { Chat, type ChatMode, Composer } from './ui/chat';
import { Logs } from './ui/logs';
import { Analysis } from './ui/analysis';
import { Settings } from './ui/settings';
import { HoneyDetails } from './ui/honey';
import { InvestigationDetails } from './ui/investigation';
import { honeyRecords } from './model/honey';
import usePanelLayout from './state/usePanelLayout';
import { SessionRail, SidebarResizer, DeleteMissionDialog, WorkspaceTopbar, type TaskTab } from './ui/shell';
import { MissionSetup } from './ui/setup';
import { DashboardView, AssetsView, FindingsView, CatalogView } from './ui/views';
import './styles.css';

export default function MissionWorkspace() {
    const m = useMission();
    const [catalogOpen, setCatalogOpen] = useState(false);
    const [taskTab, setTaskTab] = useState<TaskTab>('topology');
    const [logs, setLogs] = useState(true), [tab, setTab] = useState<InspectorTab>('timeline'), [chat, setChat] = useState<ChatMode>('hidden');
    const [settings, setSettings] = useState(false), [motion, setMotion] = useState(true);
    const [deleting, setDeleting] = useState<string | null>(null);
    const [graphExpanded, setGraphExpanded] = useState(false), [analysisExpanded, setAnalysisExpanded] = useState(false);
    const [groupOverview, setGroupOverview] = useState(false);
    const [traceCase, setTraceCase] = useState('');
    const [detail, setDetail] = useState<'honey' | 'trace' | null>(null);
    const openedQuestions = useRef(new Set<string>());
    const interaction = m.session.remote?.interaction;
    const ready = m.session.status !== 'draft';
    const { rail, setRail, railWidth, inspector, setInspector, inspectorWidth, shellStyle, separator } = usePanelLayout(ready);
    const showInspector = inspector && ready && !catalogOpen;
    const chatVisible = chat === 'expanded' || chat === 'floating' || (showInspector && tab === 'chat' && chat === 'right');
    const investigation = useMemo(() => [...m.visibleOperations].reverse().find(op => op.investigation), [m.visibleOperations]);
    const completedOperations = useMemo(() => m.session.operations.slice(0, m.session.completed), [m.session.operations, m.session.completed]);
    const fullInvestigation = useMemo(() => [...completedOperations].reverse().find(op => op.investigation)?.investigation, [completedOperations]);
    const allHoney = useMemo(() => honeyRecords(completedOperations, m.graph.nodes), [completedOperations, m.graph.nodes]);

    useEffect(() => {
        if (m.session.remote?.status !== 'paused' || !interaction || interaction.answer || openedQuestions.current.has(interaction.id)) return;
        openedQuestions.current.add(interaction.id);
        setGraphExpanded(false); setAnalysisExpanded(false); setDetail(null); setCatalogOpen(false);
        setInspector(true); setTab('chat'); setChat('right');
    }, [m.session.id, m.session.remote?.status, interaction?.id, interaction?.answer]);

    function showDetail(value: 'honey' | 'trace', caseId = '') { m.latest(); setTraceCase(caseId); setDetail(value); }

    useEffect(() => {
        const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') {
            setGraphExpanded(false);
            setAnalysisExpanded(false);
            setDetail(null);
        } };
        document.addEventListener('keydown', escape);
        return () => document.removeEventListener('keydown', escape);
    }, []);

    function resetView() {
        setDetail(null); setGraphExpanded(false); setGroupOverview(false); setAnalysisExpanded(false);
        setChat('hidden'); setInspector(true); setTab('timeline'); setTaskTab('topology'); setCatalogOpen(false);
    }

    function showChat(mode: ChatMode) {
        setChat(mode === 'workspace' ? 'expanded' : mode);
        if (mode !== 'hidden') {
            setTab('chat');
            setInspector(true);
        } else {
            setTab('timeline');
        }
    }

    function selectTab(next: InspectorTab) {
        setInspector(true); setTab(next);
        if (next === 'chat') setChat('right');
    }

    function ask(text: string, target: 'auto' | 'node' = 'auto') {
        m.ask(text, target);
        if (chat !== 'expanded') showChat('right');
    }

    function evidence(id: string) {
        const op = m.session.operations.find(op => op.id === id);
        if (op) {
            m.inspect(op);
            setTab('timeline');
            setInspector(true);
        }
    }

    function locateAsset(nodeId: string) {
        m.setSelected(nodeId);
        setTaskTab('topology');
        setTab('node');
        setInspector(true);
    }

    function rerunAsset(nodeId: string) {
        m.setSelected(nodeId);
        setTab('tools');
        setInspector(true);
    }

    return <div style={shellStyle} className={'mission-shell ' + (!motion ? 'motion-off ' : '') + (!showInspector ? 'inspector-hidden ' : '') + (!rail ? 'rail-hidden ' : '') + (graphExpanded && !catalogOpen ? 'graph-expanded ' : '')}>
        <SessionRail
            sessions={m.sessions}
            activeId={m.session.id}
            catalogOpen={catalogOpen}
            rail={rail}
            onToggle={setRail}
            onCreate={() => { m.create(); resetView(); }}
            onChoose={id => { m.choose(id); resetView(); }}
            onDelete={setDeleting}
            onCatalog={() => setCatalogOpen(v => !v)}
            onSettings={() => setSettings(true)}
        />
        <SidebarResizer side="left" width={rail ? railWidth : 44} handlers={separator('left')}/>
        <main className="mission-center">
            {m.storageError && <div role="alert" className="mission-error">{m.storageError}</div>}
            {m.agentError && <div role="alert" className="mission-error">{m.agentError}</div>}
            {catalogOpen ? <CatalogView onBack={() => setCatalogOpen(false)}/>
            : !ready ? <MissionSetup onStart={async (scope, note, options) => {
                const error = await m.start(scope, note, options);
                if (!error) { resetView(); if (options?.mode === 'chat') showChat('right'); }
                return error;
            }}/> : <div className="topology-workspace">
                <WorkspaceTopbar
                    session={m.session}
                    nodes={m.graph.nodes}
                    operations={completedOperations}
                    activeTab={taskTab}
                    onTab={setTaskTab}
                    onOpenTools={() => selectTab('tools')}
                    onToggleRun={m.toggle}
                />
                {taskTab === 'topology' ? <>
                    <div className="graph-stage">
                        <div className="canvas-toolbar" aria-label="拓扑工具">
                            <button aria-label="切换日志" title="执行日志" aria-pressed={logs} onClick={() => setLogs(v => !v)}><List size={16}/></button>
                            <button aria-label="分组总览" title="分组总览" aria-pressed={groupOverview} onClick={() => setGroupOverview(v => !v)}><Layers size={16}/></button>
                            <button aria-label={graphExpanded ? '还原拓扑' : '扩大拓扑'} title="拓扑全屏" onClick={() => setGraphExpanded(v => !v)}>{graphExpanded ? <Minimize2 size={16}/> : <Maximize2 size={16}/>}</button>
                            {!inspector && !graphExpanded && <button aria-label="展开右侧栏" title="任务详情" onClick={() => setInspector(true)}><PanelRightOpen size={16}/></button>}
                        </div>
                        <Graph key={'graph-' + m.session.id} nodes={m.graph.nodes} links={m.graph.links} selected={m.selected} overview={groupOverview} attack={investigation?.investigation} onInvestigation={id => showDetail('trace', id)} onSelect={id => { m.setSelected(id); setTab('node'); setInspector(true); }} onEvidence={evidence}/>
                        {(m.history !== null || !!m.node) && <div className="canvas-context">
                            {m.history !== null && <button onClick={m.latest}><ArrowLeft size={13}/>返回最新</button>}
                            {m.node && <button onClick={() => ask('解释选中节点及其发现依据', 'node')}><Focus size={13}/>问节点</button>}
                            {m.operation && <button onClick={() => ask('解释当前历史操作的输入、输出与证据')}><MessageSquare size={13}/>问此操作</button>}
                        </div>}
                    </div>
                    {logs && <Logs operations={m.visibleOperations} onInspect={op => { m.inspect(op); setTab('timeline'); setInspector(true); }}/>}
                    {!chatVisible && <Composer key={'composer-' + m.session.id} onSend={ask} onAskNode={() => ask('解释选中节点及其发现依据', 'node')} onAskOperation={() => ask('解释当前历史操作的输入、输出与证据')} hasNode={!!m.node} hasOperation={!!m.operation} logs={logs} report={tab === 'report'} chat={false} onLogs={() => setLogs(v => !v)} onReport={() => { setTab('report'); setInspector(true); }} onChat={() => showChat('right')} onHoney={() => showDetail('honey')} onTrace={() => showDetail('trace')}/>}
                </> : taskTab === 'assets' ? (
                    <AssetsView session={m.session} onLocateAsset={locateAsset} onRerunAsset={rerunAsset}/>
                ) : taskTab === 'findings' ? (
                    <FindingsView session={m.session} onLocateAsset={locateAsset}/>
                ) : (
                    <DashboardView session={m.session} onOpenAssets={() => setTaskTab('assets')} onOpenFindings={() => setTaskTab('findings')} onOpenTools={() => selectTab('tools')}/>
                )}
            </div>}
        </main>
        {showInspector && <Inspector mission={m} tab={tab} onTab={selectTab} chat={chat} onChat={showChat} onEvidence={evidence} onAsk={ask} onCollapse={() => setInspector(false)} onHoney={() => showDetail('honey')} onTrace={id => showDetail('trace', id)} onAnalysis={() => { setGraphExpanded(false); setAnalysisExpanded(true); }}/>}
        {ready && !catalogOpen && !graphExpanded && <SidebarResizer side="right" width={inspector ? inspectorWidth : 0} collapsed={!inspector} handlers={separator('right')}/>}
        {analysisExpanded && <Analysis operations={completedOperations} expanded onExpand={() => setAnalysisExpanded(false)}/>}
        {detail === 'honey' && <HoneyDetails records={allHoney} investigation={fullInvestigation} nodeId={m.selected} onClose={() => setDetail(null)}/>}
        {detail === 'trace' && <InvestigationDetails value={fullInvestigation} initialCase={traceCase} onClose={() => setDetail(null)}/>}
        {settings && <Settings onClose={() => setSettings(false)} motion={motion} onMotion={setMotion}/>}
        {(chat === 'expanded' || chat === 'floating') && <Chat session={m.session} mode={chat} onMode={showChat} onSend={ask} onInput={m.answerInput} busy={m.agentThinking} onHealth={() => { void m.startHealth(); }} onReport={() => { showChat('right'); setAnalysisExpanded(true); }}/>}
        {deleting && <DeleteMissionDialog title={m.sessions.find(item => item.id === deleting)?.title} onClose={() => setDeleting(null)} onConfirm={async () => { await m.remove(deleting); setDeleting(null); resetView(); }}/>}
    </div>;
}
