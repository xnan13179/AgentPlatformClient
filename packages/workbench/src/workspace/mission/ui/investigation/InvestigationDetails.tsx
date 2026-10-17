import { useEffect, useState } from 'react';
import { Fingerprint, Route, Wrench, Activity, Maximize2, Minimize2, X, Play, Pause } from 'lucide-react';
import type { Investigation } from '../../model/types';
import EventSequence from './EventSequence';
import BehaviorSequence from './BehaviorSequence';
import ToolCatalog from './ToolCatalog';
import AttributionDetails from './AttributionDetails';
import ChainOverview from './ChainOverview';
import InvestigationPicker from './InvestigationPicker';
import { investigationCases } from '../../model/investigation';
import useOutsideDismiss from '../shared/useOutsideDismiss';
type Tab = 'events' | 'behavior' | 'tools' | 'attribution';
export default function InvestigationDetails({ value: provided, initialCase = '', compact = false, popup = false, embedded = false, active = '', onEvent, onClose, onExpand }: {
    value?: Investigation;
    initialCase?: string;
    compact?: boolean;
    popup?: boolean;
    embedded?: boolean;
    active?: string;
    onEvent?: (id: string) => void;
    onClose?: () => void;
    onExpand?: (id?: string) => void;
}) {
    const [caseId, setCaseId] = useState(initialCase);
    const cases = investigationCases(provided), value = cases.find(item => item.id === caseId) ?? cases[0];
    const ref = useOutsideDismiss(popup, onClose);
    const [tab, setTab] = useState<Tab>('events'), [event, setEvent] = useState(active), [playing, setPlaying] = useState(false);
    useEffect(() => setEvent(active), [active]);
    useEffect(() => { if (!popup)
        return; const escape = (e: KeyboardEvent) => { if (e.key === 'Escape')
        onClose?.(); }; document.addEventListener('keydown', escape); return () => document.removeEventListener('keydown', escape); }, [popup, onClose]);
    useEffect(() => { if (!playing || !value)
        return; const timer = setTimeout(() => { const index = value.chain.findIndex(e => e.id === event); if (index >= value.chain.length - 1) {
        setPlaying(false);
        return;
    } const next = value.chain[index + 1]?.id ?? value.chain[0]?.id; setEvent(next); onEvent?.(next); }, 1500); return () => clearTimeout(timer); }, [playing, value, onEvent, event]);
    function select(id: string) { setEvent(id); onEvent?.(id); }
    return <section ref={ref} className={'investigation-details ' + (compact ? 'investigation-compact ' : popup ? 'chain-window ' : embedded ? 'investigation-embedded ' : 'investigation-expanded ')} aria-label={popup ? '攻击链路窗口' : '溯源详情'}>
 <header><div><Route size={19}/><div><h2>{popup ? '攻击链路' : compact ? '溯源与工具' : '完整溯源分析'}</h2><small>{value?.title ?? '行为链 · 事件链 · 工具 · 归因'}</small></div></div><div>{onExpand && <button aria-label="展开溯源详情" onClick={() => onExpand?.(value?.id)}><Maximize2 size={15}/></button>}{onClose && <button aria-label={popup ? '关闭攻击链路窗口' : '关闭溯源详情'} onClick={onClose}>{popup ? <X size={16}/> : <Minimize2 size={16}/>}</button>}</div></header>
 <InvestigationPicker cases={cases} value={value?.id ?? ''} onChange={id => { setCaseId(id); setPlaying(false); setEvent(''); }}/>
 {!value ? <div className="detail-empty"><Route size={30}/><h3>等待溯源记录</h3><p>攻击溯源阶段将关联行为、事件和工具。</p></div> : <><div className="investigation-overview"><span>候选关联</span><strong>{value.origin?.ip ?? value.chain[0]?.sourceAddress ?? '源头待补充'} <b>→</b> {value.destination?.ip ?? value.chain.at(-1)?.destinationAddress ?? '目的待补充'}</strong><small>{value.chain.length} 个事件 · {value.tools?.length ?? 0} 个工具线索</small></div>
 <nav className="investigation-tabs" aria-label="溯源详情内容">{([['events', '事件链', Activity], ['behavior', '行为链', Route], ['tools', '工具', Wrench], ['attribution', '归因', Fingerprint]] as const).map(([id, label, Icon]) => <button key={id} aria-pressed={tab === id} onClick={() => { setTab(id); setPlaying(false); }}><Icon size={13}/>{label}</button>)}</nav>
 {popup && <ChainOverview events={value.chain} active={event} onSelect={id => { select(id); setTab('events'); }}/>}
 <div className="investigation-scroll">{tab === 'events' && <><div className="chain-playbar"><button aria-label={playing ? '暂停链路回放' : '回放攻击顺序'} onClick={() => { if (!playing && event === value.chain.at(-1)?.id)
            select(value.chain[0].id); setPlaying(v => !v); }}>{playing ? <Pause size={13}/> : <Play size={13}/>}顺序回放</button><small>仅回放记录，不运行工具</small></div><EventSequence value={value} active={event} onSelect={select}/></>}{tab === 'behavior' && <BehaviorSequence value={value} onSelect={id => { select(id); setTab('events'); }}/>}{tab === 'tools' && <ToolCatalog tools={value.tools}/>}
 {tab === 'attribution' && <AttributionDetails value={value}/>}
 <details className="detail-provenance"><summary>证据与数据来源</summary><p>{value.source} · {value.summary}</p></details></div></>}
 </section>;
}
