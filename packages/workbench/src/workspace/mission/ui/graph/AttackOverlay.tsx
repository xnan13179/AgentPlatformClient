import type { CSSProperties } from 'react';
import type { AttackRouting } from '../../model/graph/attack-routes.mjs';
type Props = {
    routing: AttackRouting;
    highlight: boolean;
    active: string;
    layer: 'edges' | 'labels';
    onOpen: (id: string) => void;
};
export default function AttackOverlay({ routing, highlight, onOpen, active, layer }: Props) {
    return <>
    {routing.branches.map(branch => layer === 'edges'
            ? <path key={branch.id} className="local-event-branch" d={branch.path}/>
            : <g key={branch.id} className="local-event-panel" transform={`translate(${branch.panel.x} ${branch.panel.y})`}>
          <rect width={branch.panel.width} height={branch.panel.height} rx="13"/>
          <text x="12" y="17">节点内行为</text>
        </g>)}
    {routing.routes.map(({ event, local, path, badge, leader }, index) => <g key={event.id} data-attack-event={layer === 'edges' ? event.id : undefined} data-investigation={event.investigationId} style={event.attackColor ? { '--attack-color': event.attackColor } as CSSProperties : undefined} className={'attack-route ' + (highlight ? 'chain-selected ' : '') + (active === event.id ? 'event-current' : '')} role="button" tabIndex={0} aria-label={'攻击事件 ' + event.title} onClick={() => onOpen(event.id)} onKeyDown={key => { if (key.key === 'Enter' || key.key === ' ') {
            key.preventDefault();
            onOpen(event.id);
        } }}>
      {layer === 'edges' ? <>
        {!local && <path className="attack-route-glow" d={path}/>}
        {leader && <path className="event-badge-leader" d={leader}/>}
        <path className="attack-route-line" d={path} markerEnd={local ? undefined : `url(#attack-arrow-${event.investigationId ?? 'default'})`}/>
        <path className="attack-hit" d={path}/>
        {!local && <circle className="attack-particle" r="3"><animateMotion dur={`${3 + index * .3}s`} repeatCount="indefinite" path={path}/></circle>}
      </> : <g className={'attack-step-badge ' + (local ? 'local-event-row' : '')} transform={`translate(${badge.x} ${badge.y})`}>
        <rect width={badge.width} height={badge.height} rx={local ? 8 : 15}/>
        <text x={local ? 19 : 15} y="20">{event.sequence ?? index + 1}</text>
        {local && <text className="local-event-title" x="38" y="20">{event.title}</text>}
        <title>{event.title} · {event.time}</title>
      </g>}
    </g>)}
  </>;
}
