import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Network, Plus, MessageSquare, ArrowLeft, Trash2, PanelRightOpen, PanelLeftClose, PanelLeftOpen, Maximize2, Minimize2, Sparkles, ShieldCheck, FileText, List, Focus, Settings as SettingsIcon } from 'lucide-react';
import { useMission } from './state/useMission';
import Graph from './ui/GraphScene';
import Inspector, { type InspectorTab } from './ui/Inspector';
import Chat, { type ChatMode } from './ui/Chat';
import Logs from './ui/Logs';
import Analysis from './ui/Analysis';
import Composer from './ui/Composer';
import Settings from './ui/Settings';
import HoneyDetails from './ui/honey/HoneyDetails';
import InvestigationDetails from './ui/investigation/InvestigationDetails';
import { honeyRecords } from './model/investigation';
import './styles.css';

const status = { draft: '待开始', running: '执行中', paused: '待确认', completed: '已完成' };
export default function MissionWorkspace() {
    const m = useMission();
    const [scope, setScope] = useState('192.0.2.0/24'), [note, setNote] = useState(''), [error, setError] = useState('');
    const [logs, setLogs] = useState(true), [tab, setTab] = useState<InspectorTab>('timeline'), [chat, setChat] = useState<ChatMode>('hidden');
    const [settings, setSettings] = useState(false), [motion, setMotion] = useState(true);
    const [inspector, setInspector] = useState(true), [rail, setRail] = useState(true), [deleting, setDeleting] = useState<string | null>(null);
    const [railWidth, setRailWidth] = useState(224), [inspectorWidth, setInspectorWidth] = useState(332);
    const resize = useRef<{ side: 'left' | 'right'; x: number; width: number } | null>(null);
    const [graphExpanded, setGraphExpanded] = useState(false), [analysisExpanded, setAnalysisExpanded] = useState(false);
    const [detail,setDetail]=useState<'honey'|'trace'|null>(null);
    const ready = m.session.status !== 'draft';
    const chatVisible = chat === 'expanded' || chat === 'floating' || (inspector && tab === 'chat' && chat === 'right');
    const investigation = [...m.session.operations.slice(0, m.cursor + 1)].reverse().find(op => op.investigation);
    const completedOperations=m.session.operations.slice(0,m.session.completed);
    const fullInvestigation=[...completedOperations].reverse().find(op=>op.investigation)?.investigation;
    const allHoney=honeyRecords(completedOperations,m.graph.nodes);
    function showDetail(value:'honey'|'trace'){m.latest();setDetail(value);}
    useEffect(() => {
        const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { setGraphExpanded(false); setAnalysisExpanded(false); setDetail(null); } };
        document.addEventListener('keydown', escape);
        return () => document.removeEventListener('keydown', escape);
    }, []);
    function resetView() { setDetail(null); setGraphExpanded(false); setAnalysisExpanded(false); setChat('hidden'); setInspector(true); setTab('timeline'); }
    function showChat(mode: ChatMode) {
        setChat(mode === 'workspace' ? 'expanded' : mode);
        if (mode !== 'hidden') { setTab('chat'); setInspector(true); }
        else setTab('timeline');
    }
    function selectTab(next: InspectorTab) { setInspector(true); setTab(next); if (next === 'chat') setChat('right'); }
    function ask(text: string, target: 'auto' | 'node' = 'auto') { m.ask(text, target); if (chat !== 'expanded') showChat('right'); }
    function evidence(id: string) { const op = m.session.operations.find(op => op.id === id); if (op) { m.inspect(op); setTab('timeline'); setInspector(true); } }
    function startResize(side: 'left' | 'right', e: PointerEvent<HTMLDivElement>) {
        if (e.button !== 0) return;
        e.preventDefault();
        resize.current = { side, x: e.clientX, width: side === 'left' ? (rail ? railWidth : 44) : (inspector ? inspectorWidth : 0) };
        e.currentTarget.setPointerCapture(e.pointerId);
    }
    function moveResize(e: PointerEvent<HTMLDivElement>) {
        if (!resize.current) return;
        const { side, x, width } = resize.current;
        const next = width + (e.clientX - x) * (side === 'left' ? 1 : -1);
        const other = side === 'left' ? (inspector && ready ? inspectorWidth : 0) : (rail ? railWidth : 44);
        const max = Math.max(side === 'left' ? 180 : 280, Math.min(side === 'left' ? 360 : 520, window.innerWidth - other - 360));
        if (side === 'left') { setRail(next >= 145); if (next >= 145) setRailWidth(Math.min(max, Math.max(160, next))); }
        else { setInspector(next >= 220); if (next >= 220) setInspectorWidth(Math.min(max, Math.max(280, next))); }
    }
    function endResize(e: PointerEvent<HTMLDivElement>) { resize.current = null; if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); }
    const shellStyle = { '--rail-width': (rail ? railWidth : 44) + 'px', '--inspector-width': inspectorWidth + 'px' } as CSSProperties;
    return <div style={shellStyle} className={'mission-shell ' + (!motion ? 'motion-off ' : '') + (!inspector || !ready ? 'inspector-hidden ' : '') + (!rail ? 'rail-hidden ' : '') + (graphExpanded ? 'graph-expanded ' : '')}>
        <aside className="session-rail" aria-label="任务会话">
            {rail ? <>
                <div className="mission-brand"><span className="brand-mark"><Network size={22}/></span><strong>TraceGrid</strong><button className="rail-toggle" aria-label="隐藏左侧栏" onClick={() => setRail(false)}><PanelLeftClose size={17}/></button></div>
                <div className="brand-caption">智能安全工作空间</div>
                <button className="new-session" onClick={() => { m.create(); resetView(); }}><Plus size={18}/>新任务<Sparkles size={15}/></button>
                <div className="rail-caption">任务会话 <span>{m.sessions.length.toString().padStart(2, '0')}</span></div>
                <div className="session-list">{m.sessions.map(s => <div key={s.id} className="session-row">
                    <button className={'session-item ' + (s.id === m.session.id ? 'active' : '')} onClick={() => { m.choose(s.id); resetView(); }}><MessageSquare size={17}/><span>{s.title}<small><i className={'status-dot ' + s.status}/>{status[s.status]}</small></span></button>
                    <button className="delete-session" aria-label={'删除任务 ' + s.title} title="删除任务" onClick={() => setDeleting(s.id)}><Trash2 size={15}/></button>
                </div>)}</div>
                <footer><button className="settings-entry" aria-label="设置" onClick={() => setSettings(true)}><SettingsIcon size={18}/><span>设置</span></button></footer>
            </> : <><button className="rail-expand" aria-label="展开左侧栏" onClick={() => setRail(true)}><PanelLeftOpen size={18}/></button><button className="rail-settings" aria-label="设置" onClick={() => setSettings(true)}><SettingsIcon size={17}/></button></>}
        </aside>
        <div className="sidebar-resizer left-resizer" role="separator" aria-label="调整左侧栏宽度" aria-orientation="vertical" aria-valuemin={44} aria-valuemax={360} aria-valuenow={rail ? railWidth : 44} tabIndex={0} onPointerDown={e => startResize('left', e)} onPointerMove={moveResize} onPointerUp={endResize} onPointerCancel={endResize} onLostPointerCapture={() => { resize.current = null; }} onKeyDown={e => {
            if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return; e.preventDefault();
            if (e.key === 'Home' || (e.key === 'ArrowLeft' && railWidth <= 180)) setRail(false);
            else { setRail(true); setRailWidth(e.key === 'End' ? 224 : Math.min(360, Math.max(160, (rail ? railWidth : 140) + (e.key === 'ArrowRight' ? 20 : -20)))); }
        }}/>
        <main className="mission-center">
            {m.storageError && <div role="alert" className="mission-error">{m.storageError}</div>}
            {!ready ? <div className="setup-area"><div className="setup-intro"><span className="eyebrow"><Sparkles size={15}/> TRACEGRID WORKSPACE</span><h1>看清网络。<br/><span>让安全行动更从容。</span></h1><p>从资产发现到证据分析，在一个清晰的工作空间里<br/>与智能体一起理解网络、梳理风险。</p><div className="setup-capabilities"><span><Network size={16}/>实时拓扑</span><span><ShieldCheck size={16}/>证据分析</span><span><MessageSquare size={16}/>智能体协作</span></div></div>
                <form className="mission-setup" onSubmit={e => { e.preventDefault(); const next = m.start(scope, note); setError(next); if (!next) resetView(); }}><div className="setup-icon"><Network size={26}/></div><span className="eyebrow">START A MISSION</span><h2>开启网络任务</h2><p>设置任务范围，开始构建网络视图。</p><label>任务范围<input aria-label="任务范围" value={scope} onChange={e => setScope(e.target.value)} placeholder="192.0.2.0/24 或 192.0.2.10" required/></label><details><summary>补充主机配置 <span>可选</span></summary><label>配置备注<textarea aria-label="主机配置备注" value={note} onChange={e => setNote(e.target.value)} placeholder="系统、管理方式等非敏感信息"/><small>本机保存，请勿填写密码或密钥</small></label></details>{error && <p className="mission-error" role="alert">{error}</p>}<button className="accent-button" type="submit">开始任务 →</button></form>
            </div> : <div className="topology-workspace">
                <div className="canvas-toolbar" aria-label="拓扑工具"><button aria-label="打开对话" title="智能体对话" onClick={() => showChat('right')}><MessageSquare size={17}/></button><button aria-label="查看分析" title="分析报告" onClick={() => { setTab('report'); setInspector(true); }}><FileText size={17}/></button><button aria-label="切换日志" title="执行日志" aria-pressed={logs} onClick={() => setLogs(v => !v)}><List size={17}/></button><button aria-label={graphExpanded ? '还原拓扑' : '扩大拓扑'} title="拓扑全屏" onClick={() => setGraphExpanded(v => !v)}>{graphExpanded ? <Minimize2 size={17}/> : <Maximize2 size={17}/>}</button>{!inspector && !graphExpanded && <button aria-label="展开右侧栏" title="任务详情" onClick={() => setInspector(true)}><PanelRightOpen size={17}/></button>}</div>
                <Graph key={'graph-' + m.session.id} nodes={m.graph.nodes} links={m.graph.links} selected={m.selected} attack={investigation?.investigation} onInvestigation={() => showDetail('trace')} onSelect={id => { m.setSelected(id); setTab('node'); setInspector(true); }} onEvidence={evidence}/>
                {(m.history !== null || !!m.node) && <div className="canvas-context">{m.history !== null && <button onClick={m.latest}><ArrowLeft size={13}/>返回最新</button>}{m.node && <button onClick={() => ask('解释选中节点及其发现依据', 'node')}><Focus size={13}/>问节点</button>}{m.operation && <button onClick={() => ask('解释当前历史操作的输入、输出与证据')}><MessageSquare size={13}/>问此操作</button>}</div>}
                {logs && <Logs operations={m.session.operations.slice(0, m.cursor + 1)} onInspect={op => { m.inspect(op); setTab('timeline'); setInspector(true); }}/>}
                {!chatVisible && <Composer key={'composer-' + m.session.id} onSend={ask} onAskNode={() => ask('解释选中节点及其发现依据', 'node')} onAskOperation={() => ask('解释当前历史操作的输入、输出与证据')} hasNode={!!m.node} hasOperation={!!m.operation} logs={logs} report={tab === 'report'} chat={false} onLogs={() => setLogs(v => !v)} onReport={() => { setTab('report'); setInspector(true); }} onChat={() => showChat('right')} onHoney={() => showDetail('honey')} onTrace={() => showDetail('trace')}/>}
            </div>}
        </main>
        {inspector && ready && <Inspector mission={m} tab={tab} onTab={selectTab} chat={chat} onChat={showChat} onEvidence={evidence} onAsk={ask} onCollapse={() => setInspector(false)} onHoney={() => showDetail('honey')} onTrace={() => showDetail('trace')} onAnalysis={() => { setGraphExpanded(false); setAnalysisExpanded(true); }}/>}
        {ready && !graphExpanded && <div className={'sidebar-resizer right-resizer ' + (!inspector ? 'is-collapsed' : '')} role="separator" aria-label="调整右侧栏宽度" aria-orientation="vertical" aria-valuemin={0} aria-valuemax={520} aria-valuenow={inspector ? inspectorWidth : 0} tabIndex={0} onPointerDown={e => startResize('right', e)} onPointerMove={moveResize} onPointerUp={endResize} onPointerCancel={endResize} onLostPointerCapture={() => { resize.current = null; }} onKeyDown={e => {
            if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return; e.preventDefault();
            if (e.key === 'Home' || (e.key === 'ArrowRight' && inspectorWidth <= 280)) setInspector(false);
            else { setInspector(true); setInspectorWidth(e.key === 'End' ? 332 : Math.min(520, Math.max(280, (inspector ? inspectorWidth : 260) + (e.key === 'ArrowLeft' ? 20 : -20)))); }
        }}/>}
        {analysisExpanded && <Analysis operations={m.session.operations.slice(0, m.session.completed)} expanded onExpand={() => setAnalysisExpanded(false)}/>}
        {detail === 'honey' && <HoneyDetails records={allHoney} investigation={fullInvestigation} nodeId={m.selected} onClose={() => setDetail(null)}/>}
        {detail === 'trace' && <InvestigationDetails value={fullInvestigation} onClose={() => setDetail(null)}/>}
        {settings && <Settings onClose={() => setSettings(false)} motion={motion} onMotion={setMotion}/>}
        {(chat === 'expanded' || chat === 'floating') && <Chat session={m.session} mode={chat} onMode={showChat} onSend={ask} onReport={() => { showChat('right'); setAnalysisExpanded(true); }}/>}
        {deleting && <div className="dialog-backdrop" onKeyDown={e => { if (e.key === 'Escape') setDeleting(null); }}><section role="alertdialog" aria-modal="true" aria-labelledby="delete-title" className="delete-dialog"><Trash2 size={24}/><h2 id="delete-title">删除此任务？</h2><p>{m.sessions.find(s => s.id === deleting)?.title}</p><small>此任务的本地操作和对话记录将被删除。</small><div><button autoFocus onClick={() => setDeleting(null)}>取消</button><button className="danger-button" onClick={() => { m.remove(deleting); setDeleting(null); resetView(); }}>确认删除</button></div></section></div>}
    </div>;
}
