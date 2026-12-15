import type { CSSProperties } from 'react';
import type { MissionNode } from '../../model/types';
import type { ChainMembership } from '../../model/graph/investigations.mjs';
import GraphAsset from './GraphAsset';
export type DisplayNode = MissionNode & {
    group?: string;
    groupSize?: number;
    external?: boolean;
};
export type ScenePoint = {
    x: number;
    y: number;
    depth?: number;
};
export default function GraphNodes({ nodes, positions, spatial, selected, chainIds, membership, highlight, onSelect, onGroup }: {
    nodes: DisplayNode[];
    positions: Map<string, ScenePoint>;
    spatial: boolean;
    selected: string;
    chainIds: string[];
    membership?: Map<string, ChainMembership[]>;
    highlight: boolean;
    onSelect: (id: string) => void;
    onGroup: (id: string) => void;
}) {
    return <>{[...nodes].sort((a, b) => (positions.get(b.id)?.depth ?? 0) - (positions.get(a.id)?.depth ?? 0)).map(n => {
            const p = positions.get(n.id)!;
            const chain = chainIds.includes(n.id);
            const activate = () => n.group ? onGroup(n.group) : onSelect(n.id);
            const chains = membership?.get(n.id) ?? [];
            return <g key={n.id} data-node={n.id} data-external={n.external || undefined} data-type={n.type} data-chain-count={chains.length || undefined} style={chains.length ? { '--attack-color': chains.length > 1 ? '#4166b8' : chains[0].color } as CSSProperties : undefined} role="button" tabIndex={0} aria-label={(n.group ? '展开分组 ' : '选择节点 ') + n.name + (n.group && n.observationState === 'candidate' ? ' · ' + n.ip : '')} className={['mission-node', selected === n.id ? 'selected' : '', n.risk ? 'risk' : '', n.honey ? 'honey' : '', n.external ? 'external-node' : '', chain ? 'attack-node' : '', highlight ? (chain ? 'chain-highlight' : 'chain-muted') : ''].join(' ')} onClick={activate} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                activate();
            } }} transform={`translate(${p.x} ${p.y})`}>
      {spatial && <g className="asset-platform" transform="translate(0 40)"><ellipse className="node-ground" rx="53" ry="19"/><ellipse className="platform-ring" rx="44" ry="15"/><ellipse className="platform-orbit" rx="60" ry="22"/></g>}
      <circle className="node-halo" r={spatial ? 56 : 65}/><GraphAsset type={n.type} category={n.identity?.category || n.groupKey} spatial={spatial}/>
      {selected === n.id && <path className="selection-brackets" d={spatial ? 'M-44 -23V-54H-26M26 -54H44V-23M-44 17V36H-26M26 36H44V17' : 'M-90 -24V-44H-70M70 -44H90V-24M-90 24V44H-70M70 44H90V24'}/>}
      <text className="node-name" x={spatial ? 0 : -24} y={spatial ? 57 : -8}>{n.name}</text><text className="node-ip" x={spatial ? 0 : -24} y={spatial ? 76 : 12}>{n.external ? n.ip : n.group ? `${n.groupSize} ${n.observationState === 'candidate' ? '个地址' : '个资源'} · 点击展开` : n.ip}</text>
      {n.group && n.observationState === 'candidate' && <text className="node-category" x={spatial ? 0 : -24} y={spatial ? 94 : 30}>{n.ip}</text>}
      {!n.group && n.identity?.category && chains.length < 2 && <text className="node-category" x={spatial ? 0 : -24} y={spatial ? 94 : 30}>{n.identity.category}</text>}
      {chains.length > 1 && <text className="shared-chain-label" x={spatial ? 0 : -24} y={spatial ? 94 : 30}>关联 {chains.length} 条链</text>}
      {n.honey && <g className="honey-mark" transform={spatial ? 'translate(34 -38)' : 'translate(74 -39)'}><circle r="11"/><text y="5">H</text></g>}
    </g>;
        })}</>;
}
