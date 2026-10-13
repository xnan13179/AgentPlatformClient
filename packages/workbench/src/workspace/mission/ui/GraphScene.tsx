import { useMemo, useRef, useState } from 'react';
import { project3D, worldPoint } from '../../../lib/space.mjs';
import { graphView, layoutGraph, separateProjected, boundsOf } from '../model/graph/view.mjs';
import { attackGraph } from '../model/graph/attack.mjs';
import type { MissionNode, Investigation } from '../model/types';
import GraphNodes, {type ScenePoint, type DisplayNode} from './graph/GraphNodes';
import GraphEdges, {type SceneLink} from './graph/GraphEdges';
import AttackOverlay from './graph/AttackOverlay';
import GraphControls from './graph/GraphControls';
import useGraphCapacity from './graph/useGraphCapacity';
import InvestigationDetails from './investigation/InvestigationDetails';
type Props={nodes:MissionNode[];links:SceneLink[];selected:string;onSelect:(id:string)=>void;onEvidence:(id:string)=>void;attack?:Investigation;onInvestigation?:()=>void};
export default function Graph({nodes,links,selected,onSelect,onEvidence,attack,onInvestigation}:Props) {
 const [view,setView]=useState<'2d'|'3d'>('3d'),[zoom,setZoom]=useState(1),[pan,setPan]=useState({x:0,y:0}),[yaw,setYaw]=useState(-.25);
 const [query,setQuery]=useState(''),[group,setGroup]=useState(''),[page,setPage]=useState(0),[focus,setFocus]=useState(false),[chainWindow,setChainWindow]=useState(false),[activeEvent,setActiveEvent]=useState('');
 const drag=useRef<{x:number;y:number;px:number;py:number;yaw:number}|null>(null);
 const {ref:graphRef,pageSize}=useGraphCapacity();
 const story=useMemo(()=>attackGraph(nodes,attack),[nodes,attack]);
 const graph=useMemo(()=>graphView(story.nodes,links,{query,group,page,focusIds:story.chainIds,pageSize}),[story,links,query,group,page,pageSize]);
 const scene=useMemo(()=>layoutGraph(graph.nodes,[...graph.links,...story.events.map(e=>({source:e.sourceNode!,target:e.targetNode!}))]) as DisplayNode[],[graph,story]);
 const positions=useMemo(()=>{
   const points=scene.map(n=>{if(view==='2d')return {id:n.id,x:n.x,y:n.y};const p=project3D(worldPoint(n.x,n.y,60,1100,Math.max(900,...scene.map(n=>n.y+100))),{yaw,pitch:.75,zoom:1});return {id:n.id,...p};});
   return new Map<string,ScenePoint>((view==='3d'?separateProjected(points):points).map(p=>[p.id,p]));
 },[scene,view,yaw]);
 const frame=boundsOf([...positions.values()],view==='3d');const chainSelected=chainWindow||story.chainIds.includes(selected);
 const viewport={x:pan.x+frame.x+frame.width*(1-1/zoom)/2,y:pan.y+frame.y+frame.height*(1-1/zoom)/2,width:frame.width/zoom,height:frame.height/zoom};
 function reset(){setZoom(1);setPan({x:0,y:0});setYaw(-.25);}
 function openChain(id:string){setActiveEvent(id);setChainWindow(true);}
 function expandGroup(value:string){setGroup(value);setPage(0);reset();}
 return <div ref={graphRef} className={'mission-graph view-'+view}>
 <div className="graph-view-toggle" aria-label="拓扑维度">{(['2d','3d'] as const).map(v=><button key={v} aria-pressed={view===v} onClick={()=>{setView(v);reset();}}>{v.toUpperCase()}</button>)}</div>
 <GraphControls query={query} onQuery={value=>{setQuery(value);setGroup('');setPage(0);reset();}} group={group} onBack={()=>expandGroup('')} grouped={graph.grouped} page={Math.min(page,graph.pages-1)} pages={graph.pages} total={graph.total} onPage={value=>{setPage(value);reset();}} focus={focus} onFocus={()=>setFocus(v=>!v)} selected={!!selected}/>
 <svg aria-label="网络拓扑画布" viewBox={`${viewport.x} ${viewport.y} ${viewport.width} ${viewport.height}`} onWheel={e=>setZoom(z=>Math.max(.45,Math.min(4,z+(e.deltaY<0?.15:-.15))))} onPointerDown={e=>{if((e.target as Element).closest('[data-node],[data-edge],[data-attack-event]'))return;drag.current={x:e.clientX,y:e.clientY,px:pan.x,py:pan.y,yaw};e.currentTarget.setPointerCapture(e.pointerId);}} onPointerMove={e=>{if(!drag.current)return;if(view==='3d'&&!e.shiftKey){setYaw(drag.current.yaw+(e.clientX-drag.current.x)*.005);return;}const r=e.currentTarget.getBoundingClientRect();const scale=Math.min(r.width/viewport.width,r.height/viewport.height);setPan({x:drag.current.px-(e.clientX-drag.current.x)/scale,y:drag.current.py-(e.clientY-drag.current.y)/scale});}} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}>
 <defs><pattern id="mission-grid" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#648cb5" opacity=".25"/></pattern><filter id="link-glow"><feGaussianBlur stdDeviation="3"/></filter><marker id="attack-arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5 0 10Z" fill="#de365a"/></marker></defs>
 <rect x={viewport.x} y={viewport.y} width={viewport.width} height={viewport.height} fill="url(#mission-grid)"/>
 <GraphEdges links={graph.links} positions={positions} spatial={view==='3d'} selected={selected} focus={focus} onEvidence={onEvidence}/>
 <AttackOverlay active={activeEvent} layer="edges" spatial={view==='3d'} events={story.events} positions={positions} highlight={chainSelected} onOpen={openChain}/>
 <GraphNodes nodes={scene} positions={positions} spatial={view==='3d'} selected={selected} chainIds={story.chainIds} highlight={chainSelected} onSelect={id=>{if(story.nodes.find(n=>n.id===id)?.external)openChain(story.events.find(e=>e.sourceNode===id||e.targetNode===id)?.id??'');else onSelect(id);}} onGroup={expandGroup}/>
 <AttackOverlay active={activeEvent} layer="labels" spatial={view==='3d'} events={story.events} positions={positions} highlight={chainSelected} onOpen={openChain}/>
 </svg>
 {!scene.length&&<div className="graph-empty">{query?'没有匹配的资产':'等待资产发现'}</div>}
 {story.events.length>0&&<button className="attack-alert" aria-label="查看完整攻击链" onClick={()=>openChain(story.events[0].id)}><span className="attack-alert-dot"/><span><strong>攻击链 · {story.events.length} 个顺序事件</strong><small>候选关联 · 点击查看行为、工具与完整链路</small></span></button>}
 <div className="graph-key"><span>● 资产</span><span className="risk-text">● 待复核</span><span className="honey-text">● 蜜点</span>{attack&&<span className="attack-key">● 攻击链</span>}</div>
 <div className="zoom-bar"><button aria-label="缩小" onClick={()=>setZoom(z=>Math.max(.45,z-.15))}>−</button><span>{Math.round(zoom*100)}%</span><button aria-label="放大" onClick={()=>setZoom(z=>Math.min(4,z+.15))}>+</button><button onClick={reset}>适应</button></div>
 {chainWindow&&attack&&<InvestigationDetails value={attack} popup active={activeEvent} onEvent={setActiveEvent} onClose={()=>setChainWindow(false)} onExpand={()=>{setChainWindow(false);onInvestigation?.();}}/>}
 </div>;
}
