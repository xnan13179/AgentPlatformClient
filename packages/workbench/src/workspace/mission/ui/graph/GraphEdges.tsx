import type { ScenePoint } from './GraphNodes';
export type SceneLink = {
    id: string;
    source: string;
    target: string;
    createdBy?: string;
    count?: number;
};
export default function GraphEdges({ links, positions, spatial, selected, focus, onEvidence }: {
    links: SceneLink[];
    positions: Map<string, ScenePoint>;
    spatial: boolean;
    selected: string;
    focus: boolean;
    onEvidence: (id: string) => void;
}) {
    return <>{links.filter(l => !focus || l.source === selected || l.target === selected).map(l => {
            const a = positions.get(l.source), b = positions.get(l.target);
            if (!a || !b)
                return null;
            const bend = (a.y + b.y) / 2;
            const d = spatial ? `M${a.x} ${a.y + 20} C${a.x} ${bend} ${b.x} ${bend} ${b.x} ${b.y}` : `M${a.x} ${a.y + 40} C${a.x} ${bend} ${b.x} ${bend} ${b.x} ${b.y - 40}`;
            return <g key={l.id} className="mission-edge" data-edge={l.id} role="button" tabIndex={0} aria-label={'连接证据 ' + l.id} onClick={() => l.createdBy && onEvidence(l.createdBy)} onKeyDown={e => { if (e.key === 'Enter' && l.createdBy)
                onEvidence(l.createdBy); }}><path d={d}/><path className="edge-hit" d={d}/>{links.length < 24 && <circle className="flow-particle" r="2"><animateMotion dur="4s" repeatCount="indefinite" path={d}/></circle>}</g>;
        })}</>;
}
