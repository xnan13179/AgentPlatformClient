import type { Investigation } from '../../model/types';
import { behaviorChain } from '../../model/investigation';
export default function BehaviorSequence({ value, onSelect }: {
    value: Investigation;
    onSelect: (id: string) => void;
}) {
    return <ol className="behavior-sequence">{behaviorChain(value).map(b => <li key={b.id}><span>{String(b.sequence).padStart(2, '0')}</span><div><h3>{b.title}</h3><p>{b.description}</p><div>{b.eventIds.map(id => { const e = value.chain.find(e => e.id === id); return <button key={id} onClick={() => onSelect(id)}>{e?.time} · {e?.title ?? id}</button>; })}</div></div></li>)}</ol>;
}
