import { useState, useRef } from 'react';
import { project3D, worldPoint } from '../../../lib/space.mjs';
import type { MissionNode } from '../model/types';
import GraphAsset from './GraphAsset';
type Props = {
    nodes: MissionNode[];
    links: {
        id: string;
        source: string;
        target: string;
        createdBy?: string;
    }[];
    selected: string;
    onSelect: (id: string) => void;
    onEvidence: (id: string) => void;
};
export default function Graph({ nodes, links, selected, onSelect, onEvidence }: Props) {
    const [view, setView] = useState<'2d' | '3d'>('2d'), [zoom, setZoom] = useState(1.12), [pan, setPan] = useState({ x: 0, y: 0 }), [yaw, setYaw] = useState(-.25), drag = useRef<{
        x: number;
        y: number;
        px: number;
        py: number;
        yaw: number;
    } | null>(null);
    const camera = { yaw, pitch: .75, zoom: 1 };
    const point = (n: MissionNode, height = 0): {x:number;y:number;depth?:number} => view === '2d' ? { x: n.x, y: n.y } : project3D(worldPoint(n.x, n.y + (n.type === '网关' ? -55 : n.type === '交换机' ? 0 : 25), height, 920, 550), camera);
    const byId = new Map(nodes.map(n => [n.id, n]));
    function reset() { setZoom(1.12); setPan({ x: 0, y: 0 }); setYaw(-.25); }
    return <div className={'mission-graph view-' + view}><div className="graph-view-toggle" aria-label="拓扑维度"><button aria-pressed={view === '2d'} onClick={() => { setView('2d'); reset(); }}>2D</button><button aria-pressed={view === '3d'} onClick={() => { setView('3d'); reset(); }}>3D</button></div><svg aria-label="网络拓扑画布" viewBox={`${pan.x + (view === '2d' ? -60 : 0) + (view === '3d' ? 1100 : 1040)*(1-1/zoom)/2} ${pan.y + (view === '2d' ? -40 : -10) + (view === '3d' ? 650 : 640)*(1-1/zoom)/2} ${(view === '3d' ? 1100 : 1040) / zoom} ${(view === '3d' ? 650 : 640) / zoom}`} onWheel={e => { setZoom(z => Math.max(.6, Math.min(2.5, z + (e.deltaY < 0 ? .1 : -.1)))); }} onPointerDown={e => { if ((e.target as Element).closest('[data-node],[data-edge]'))
        return; drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y, yaw }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={e => { if (!drag.current)
        return; if (view === '3d') {
        setYaw(drag.current.yaw + (e.clientX - drag.current.x) * .007);
        return;
    } const r = e.currentTarget.getBoundingClientRect(); setPan({ x: drag.current.px - (e.clientX - drag.current.x) * 920 / zoom / r.width, y: drag.current.py - (e.clientY - drag.current.y) * 550 / zoom / r.height }); }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
 <defs><pattern id="mission-grid" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#49759c" opacity=".45"/></pattern><radialGradient id="scene-aura"><stop stopColor="#1872ae" stopOpacity=".22"/><stop offset="1" stopColor="#071322" stopOpacity="0"/></radialGradient><linearGradient id="device-surface" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#263c59"/><stop offset="1" stopColor="#152035"/></linearGradient><filter id="link-glow"><feGaussianBlur stdDeviation="3"/></filter></defs>
 <g className="scene-atmosphere" aria-hidden="true"><ellipse cx="550" cy="320" rx="500" ry="260" fill="url(#scene-aura)"/>{Array.from({length:42},(_,i)=><circle key={i} cx={(i*137+73)%1080} cy={(i*83+41)%640} r={i%3===0?1.5:.7} fill="#68c8ff" opacity={.08+(i%5)*.025}/>)}</g>
 {view === '2d' ? <rect width="2000" height="1500" x="-500" y="-400" fill="url(#mission-grid)"/> : <g className="floor-grid">{Array.from({ length: 19 }, (_, i) => { const a = project3D(worldPoint(i * 60, 0, 0, 920, 550), camera), b = project3D(worldPoint(i * 60, 600, 0, 920, 550), camera), c = project3D(worldPoint(0, i * 35, 0, 920, 550), camera), d = project3D(worldPoint(1000, i * 35, 0, 920, 550), camera); return <g key={i}><line x1={a.x} y1={a.y} x2={b.x} y2={b.y}/><line x1={c.x} y1={c.y} x2={d.x} y2={d.y}/></g>; })}</g>}
 {links.map((l, i) => { const an = byId.get(l.source), bn = byId.get(l.target); if (!an || !bn)
        return null; const a = point(an, 60), b = point(bn, 60), d = `M${a.x} ${a.y} Q${(a.x + b.x) / 2} ${(a.y + b.y) / 2 - 30} ${b.x} ${b.y}`; return <g key={l.id} className="mission-edge" data-edge={l.id} role="button" tabIndex={0} aria-label={'连接证据 ' + an.name + ' ' + bn.name} onClick={() => l.createdBy && onEvidence(l.createdBy)} onKeyDown={e => { if (e.key === 'Enter' && l.createdBy)
        onEvidence(l.createdBy); }}><path className="edge-glow" d={d}/><path d={d}/><path className="flow-line" d={d}/><path className="edge-hit" d={d}/>{[0, 1, 2].map(p => <circle key={p} className="flow-particle" r={p ? 2 : 3}><animateMotion dur={`${2.5 + i * .3}s`} begin={`${-p * 1.5}s`} repeatCount="indefinite" path={d}/></circle>)}</g>; })}
 {[...nodes].sort((a,b) => view === '3d' ? point(b).depth! - point(a).depth! : 0).map(n => {
            const a = point(n, 60), ground = point(n);
            return <g key={n.id} data-node={n.id} role="button" tabIndex={0} aria-label={'选择节点 ' + n.name} data-type={n.type} className={['mission-node', selected === n.id ? 'selected' : '', n.risk ? 'risk' : '', n.honey ? 'honey' : ''].join(' ')} onClick={() => onSelect(n.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(n.id);
            } }}>
 {view === '3d' && <g className="asset-platform" transform={`translate(${ground.x} ${ground.y})`}><ellipse className="node-ground" rx="53" ry="19"/><ellipse className="platform-ring" rx="44" ry="15"/><ellipse className="platform-orbit" rx="60" ry="22"/><path className="platform-cross" d="M-68 0H-55M55 0H68M0 -28V-22M0 22V28"/></g>}
 {view === '3d' && <line className="node-uplink" x1={ground.x} y1={ground.y} x2={a.x} y2={a.y}/>}
 <g transform={`translate(${a.x} ${a.y})`}><circle className="node-halo" r={view === '3d' ? 56 : 65}/>{view === '3d' && <circle className="asset-orbit" r="51"/>}<GraphAsset type={n.type} spatial={view === '3d'}/>{selected === n.id && <path className="selection-brackets" d={view === '2d' ? 'M-90 -24V-44H-70M70 -44H90V-24M-90 24V44H-70M70 44H90V24' : 'M-44 -23V-54H-26M26 -54H44V-23M-44 17V36H-26M26 36H44V17'}/>}<text x={view === '2d' ? -24 : 0} y={view === '2d' ? -8 : 51} className="node-name">{n.name}</text><text x={view === '2d' ? -24 : 0} y={view === '2d' ? 12 : 70} className="node-ip">{n.ip}</text>{view === '2d' && <text x="-24" y="30" className="node-category">{n.honey ? '蜜点' : n.risk ? '待复核' : ''}</text>}{n.honey && <g className="honey-mark" transform={view === '2d' ? 'translate(74 -39)' : 'translate(34 -38)'}><circle r="11"/><text y="5">H</text></g>}</g></g>;
        })}
 </svg>{!nodes.length && <div className="graph-empty"><span className="radar-ring"/>等待资产发现</div>}<div className="graph-key"><span>● 资产</span><span className="risk-text">● 待复核</span><span className="honey-text">● 蜜点</span></div><div className="zoom-bar"><button aria-label="缩小" onClick={() => setZoom(z => Math.max(.6, z - .15))}>−</button><span>{Math.round(zoom * 100)}%</span><button aria-label="放大" onClick={() => setZoom(z => Math.min(2.5, z + .15))}>+</button><button onClick={reset}>适应</button></div></div>;
}
