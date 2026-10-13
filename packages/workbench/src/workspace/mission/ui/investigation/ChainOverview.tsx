import type { AttackEvent } from '../../model/types';

export default function ChainOverview({ events, active, onSelect }: {
  events: AttackEvent[];
  active: string;
  onSelect: (id: string) => void;
}) {
  return <nav className="chain-overview" aria-label="完整事件顺序">
    {events.map((event, index) => <button
      key={event.id}
      aria-pressed={active === event.id}
      onClick={() => onSelect(event.id)}
    >
      <b>{String(event.sequence ?? index + 1).padStart(2, '0')}</b>
      <span>{event.title}</span>
    </button>)}
  </nav>;
}
