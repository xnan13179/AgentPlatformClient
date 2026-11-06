import { X, MessageSquare, History } from 'lucide-react';
import type { Operation } from '../../model/types';
import MarkdownContent from '../shared/MarkdownContent';

export default function OperationEvidence({ operation, onClose, onAsk, onHistory }: {
    operation: Operation; onClose: () => void; onAsk: () => void; onHistory: () => void;
}) {
    const result = operation.result;
    const output = /^[\s]*[\[{]/.test(operation.output)
        ? '这条旧记录保存了原始工具数据，可让智能体结合任务证据解释。' : operation.output;
    return <section className="operation-evidence" aria-label="探测结果说明" id={'evidence-' + operation.index}>
        <header><strong>{result ? '探测结果' : '操作说明'}</strong><span>{result?.status || (operation.evidence ? '已记录' : '流程说明')}</span><button aria-label="关闭证据说明" onClick={onClose}><X size={14}/></button></header>
        <MarkdownContent text={result?.summary || output}/>
        {result && <>
            {result.facts.length > 0 && <dl>{result.facts.map((fact, i) => <div key={i}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl>}
            {result.observations.length > 0 && <div className="evidence-observations"><h4>实际观测</h4><ul>{result.observations.map((value, i) => <li key={i}>{value}</li>)}</ul></div>}
            {result.limitations.length > 0 && <div className="evidence-limitations"><h4>检查局限</h4>{result.limitations.map((value, i) => <p key={i}>{value}</p>)}</div>}
        </>}
        <footer><button onClick={onAsk}><MessageSquare size={12}/>让智能体解释</button><button onClick={onHistory}><History size={12}/>查看此刻拓扑</button></footer>
    </section>;
}
