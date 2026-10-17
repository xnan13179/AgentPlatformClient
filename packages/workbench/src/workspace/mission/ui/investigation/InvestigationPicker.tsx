import type { Investigation } from '../../model/types';
export default function InvestigationPicker({ cases, value, onChange }: {
    cases: Investigation[];
    value: string;
    onChange: (id: string) => void;
}) {
    if (cases.length < 2)
        return null;
    return <label className="investigation-picker">
    <span>{cases.length} 条攻击链</span>
    <select aria-label="切换攻击链" value={value} onChange={event => onChange(event.target.value)}>
      {cases.map((item, index) => <option key={item.id ?? index} value={item.id ?? String(index)}>
        {String(index + 1).padStart(2, '0')} · {item.title ?? '攻击链'} · {item.chain.length} 事件
      </option>)}
    </select>
  </label>;
}
