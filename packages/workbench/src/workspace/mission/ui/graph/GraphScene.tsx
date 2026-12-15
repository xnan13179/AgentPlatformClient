import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { createGraphScene } from '../../model/graph/scene.mjs';
import type { MissionNode, Investigation } from '../../model/types';
import GraphNodes from './GraphNodes';
import GraphEdges, { type SceneLink } from './GraphEdges';
import AttackOverlay from './AttackOverlay';
import GraphControls from './GraphControls';
import PageStrip from './HostDirectory';
import GraphDefinitions from './GraphDefinitions';
import GraphInvestigations from './GraphInvestigations';
import useGraphCapacity from './useGraphCapacity';
import useGraphCamera from './state/useGraphCamera';
import useGraphExplorer from './state/useGraphExplorer';
import { InvestigationDetails } from '../investigation';
import { resourceCountLabel } from '../../model/graph/counts.mjs';
type Props = {
    nodes: MissionNode[];
    links: SceneLink[];
    selected: string;
    onSelect: (id: string) => void;
    onEvidence: (id: string) => void;
    attack?: Investigation;
    onInvestigation?: (id?: string) => void;
    overview?: boolean;
};
export default function Graph({ nodes, links, selected, onSelect, onEvidence, attack, onInvestigation, overview = false }: Props) {
    const camera = useGraphCamera(), explorer = useGraphExplorer(camera.reset);
    useEffect(() => { if (overview)
        explorer.expandGroup(''); else explorer.resetOverview(); }, [overview]);
    const { ref: graphRef, pageSize } = useGraphCapacity();
    const [windowCase, setWindowCase] = useState<string | null>(null), [activeEvent, setActiveEvent] = useState('');
    const { view, yaw } = camera;
    const { query, group, page, chainOnly, caseId, focus } = explorer;
    const showOverview = (overview || explorer.groupOverview) && !group;
    const projection = useMemo(() => createGraphScene(nodes, links, attack, { caseId, chainOnly, query, group, page, pageSize, overview: showOverview, view, yaw }), [nodes, links, attack, caseId, chainOnly, query, group, page, pageSize, showOverview, view, yaw]);
    const { story, graph, scene, positions, routing, frame, spatial } = projection;
    const viewport = camera.viewport(frame);
    const windowInvestigation = story.cases.find(item => item.id === windowCase);
    const chainSelected = windowCase !== null || story.cases.length > 1 || story.chainIds.includes(selected);
    function openChain(id: string) {
        const event = story.events.find(item => item.id === id);
        setActiveEvent(id);
        setWindowCase(event?.investigationId ?? story.active?.id ?? story.cases[0]?.id ?? '');
    }
    function selectCase(id: string) { explorer.selectCase(id); setWindowCase(null); setActiveEvent(''); }
    const currentPage = Math.min(page, graph.pages - 1);
    const insideGroup = group !== '';
    return <div ref={graphRef} style={{ '--attack-color': story.active?.color ?? '#c63c54' } as CSSProperties} className={'mission-graph view-' + view + (story.cases.length > 1 ? ' multiple-investigations' : '') + (camera.dragging ? ' is-panning' : '')}>
    <div className="graph-view-toggle" aria-label="拓扑维度">{(['2d', '3d'] as const).map(value => <button key={value} aria-pressed={view === value} onClick={() => camera.changeView(value)}>{value.toUpperCase()}</button>)}</div>
    {insideGroup || (graph.pages > 1 && !showOverview)
        ? <PageStrip page={currentPage} pages={graph.pages} total={insideGroup ? (graph.shown ?? graph.total) : graph.total} query={query} onQuery={explorer.search} onPage={explorer.changePage} groups={insideGroup ? (graph.directories ?? []) : []} current={group} onGroup={explorer.expandGroup} onAll={insideGroup ? explorer.backGroup : undefined}/>
        : <GraphControls summary={resourceCountLabel(nodes)} query={query} onQuery={explorer.search} group={group} onBack={explorer.backGroup} grouped={graph.grouped} page={currentPage} pages={graph.pages} total={graph.total} onPage={explorer.changePage} focus={focus} onFocus={explorer.toggleFocus} selected={!!selected}/>}
    <svg aria-label="网络拓扑画布" viewBox={`${viewport.x} ${viewport.y} ${viewport.width} ${viewport.height}`} onWheel={event => camera.changeZoom(event.deltaY < 0 ? .15 : -.15)} onPointerDown={camera.begin} onPointerMove={event => camera.move(event, viewport)} onPointerUp={camera.end} onPointerCancel={camera.end} onLostPointerCapture={camera.end}>
      <title>{spatial?'拖动画布平移 · 滚轮缩放 · Alt + 拖动旋转':'拖动画布平移 · 滚轮缩放'}</title>
      <GraphDefinitions cases={story.cases}/>
      <rect x={viewport.x} y={viewport.y} width={viewport.width} height={viewport.height} fill="url(#mission-grid)"/>
      <GraphEdges links={graph.links} positions={positions} spatial={spatial} selected={selected} focus={focus} onEvidence={onEvidence}/>
      <AttackOverlay active={activeEvent} layer="edges" routing={routing} highlight={chainSelected} onOpen={openChain}/>
      <GraphNodes nodes={scene} positions={positions} spatial={spatial} selected={selected} chainIds={story.chainIds} membership={story.membership} highlight={chainSelected} onSelect={id => {
            if (story.nodes.find(node => node.id === id)?.external)
                openChain(story.events.find(event => event.sourceNode === id || event.targetNode === id)?.id ?? '');
            else
                onSelect(id);
        }} onGroup={explorer.expandGroup}/>
      <AttackOverlay active={activeEvent} layer="labels" routing={routing} highlight={chainSelected} onOpen={openChain}/>
    </svg>
    {!scene.length && <div className="graph-empty">{query ? '没有匹配的资产' : '等待资产发现'}</div>}
    <GraphInvestigations cases={story.cases} value={story.active?.id ?? ''} chainOnly={chainOnly} onChange={selectCase} onFocus={explorer.toggleChain} onOpen={()=>openChain(story.events[0]?.id??'')}/>
    {story.events.length > 0 && story.cases.length<2 && <button className="attack-alert" aria-label="查看完整攻击链" onClick={() => openChain(story.events[0].id)}><span className="attack-alert-dot"/><span><strong>{story.cases.length > 1 ? (story.active?.title ?? `${story.cases.length} 个来源 · ${story.cases.length} 条攻击链`) : '攻击链'} · {story.events.length} 个事件</strong><small>候选关联 · 点击查看行为、工具与完整链路</small></span></button>}
    <div className="graph-key"><span>● 资产</span><span className="risk-text">● 待复核</span><span className="honey-text">● 蜜点</span>{attack && <span className="attack-key">● 攻击链</span>}{!story.active && story.cases.length > 1 && <span className="shared-chain-key">● 多链共用资产</span>}</div>
    <div className="zoom-bar"><button aria-label="缩小" onClick={() => camera.changeZoom(-.15)}>−</button><span>{Math.round(camera.zoom * 100)}%</span><button aria-label="放大" onClick={() => camera.changeZoom(.15)}>+</button><button onClick={camera.reset}>适应</button></div>
    {windowCase !== null && windowInvestigation && <InvestigationDetails key={windowCase} value={windowInvestigation} popup active={activeEvent} onEvent={setActiveEvent} onClose={() => setWindowCase(null)} onExpand={() => { setWindowCase(null); onInvestigation?.(windowInvestigation.id); }}/>}
  </div>;
}
