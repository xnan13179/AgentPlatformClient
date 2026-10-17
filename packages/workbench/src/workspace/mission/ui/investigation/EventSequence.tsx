import { useEffect, useRef } from 'react';
import type { Investigation } from '../../model/types';
export default function EventSequence({ value, active, onSelect }: {
    value: Investigation;
    active: string;
    onSelect: (id: string) => void;
}) {
    const list = useRef<HTMLOListElement>(null);
    useEffect(() => { list.current?.querySelector('[aria-pressed="true"]')?.closest('li')?.scrollIntoView({ block: 'nearest' }); }, [active]);
    return <ol ref={list} className="event-sequence">{value.chain.map((event, i) => <li key={event.id}><button aria-pressed={active === event.id} onClick={() => onSelect(event.id)}><span className="event-index">{String(event.sequence ?? i + 1).padStart(2, '0')}</span><span><strong>{event.title}</strong><small>{event.time} · {event.protocol ?? event.certainty}</small></span><span className="event-tool">{value.tools?.find(t => t.id === event.toolId)?.name ?? '工具未记录'}</span></button><div className="event-flow"><span>{event.sourceName ?? event.sourceNode ?? event.asset}<code>{event.sourceAddress ?? event.asset}</code></span><b>→</b><span>{event.targetName ?? event.targetNode ?? event.asset}<code>{event.destinationAddress ?? event.asset}</code></span></div><p>{event.action ?? event.detail}</p><small className="event-evidence">{event.evidence} · {event.certainty}</small></li>)}</ol>;
}
