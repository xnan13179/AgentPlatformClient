import { useState, type CSSProperties } from 'react';
import { ChevronDown, Route } from 'lucide-react';
import useOutsideDismiss from '../shared/useOutsideDismiss';
import type { Investigation } from '../../model/types';
export default function GraphInvestigations({ cases, value, chainOnly, onChange, onFocus, onOpen }: {
    cases: Investigation[];
    value: string;
    chainOnly: boolean;
    onChange: (id: string) => void;
    onFocus: () => void;
    onOpen:()=>void;
}) {
    const [open,setOpen]=useState(false);
    const ref=useOutsideDismiss(open,()=>setOpen(false));
    if (cases.length < 2)
        return null;
    return <section ref={ref} className="graph-investigation-picker">
    <div className="graph-investigation-actions">
      <label className="investigation-picker"><Route size={14}/><span className="sr-only">{cases.length} 个来源</span>
        <select aria-label="切换攻击链" value={value} onChange={event => onChange(event.target.value)}>
          <option value="">全部来源（{cases.length}）</option>
          {cases.map((item, index) => <option key={item.id} value={item.id}>{item.origin?.ip} · {item.title}</option>)}
        </select>
      </label>
      {value && <button className="chain-focus-button" aria-label="聚焦当前攻击链" aria-pressed={chainOnly} onClick={onFocus}>{chainOnly ? '还原' : '聚焦'}</button>}
      <button className="source-menu-trigger" aria-label="展开攻击来源列表" aria-expanded={open} title="查看所有来源" onClick={()=>setOpen(value=>!value)}><ChevronDown size={14}/></button>
      <button className="attack-summary" aria-label="查看完整攻击链" onClick={onOpen}>{(cases.find(item=>item.id===value)?.chain??cases.flatMap(item=>item.chain)).length} 事件 ↗</button>
    </div>
    {open&&<nav className="attack-source-legend" aria-label="攻击来源">
      {cases.map((item, index) => <button key={item.id} style={{ '--source-color': item.color } as CSSProperties} aria-label={'查看来源 ' + item.origin?.ip} aria-pressed={value === item.id} onClick={() => {onChange(value === item.id ? '' : item.id ?? '');setOpen(false);}}>
        <i />{String(index + 1).padStart(2, '0')}<span>{item.origin?.ip}</span><small>{item.chain.length} 事件</small>
      </button>)}
    </nav>}
  </section>;
}
