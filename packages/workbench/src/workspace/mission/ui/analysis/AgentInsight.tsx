import { ChevronDown, Sparkles } from 'lucide-react';

function inline(text: string) {
    return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => part.startsWith('**')
        ? <strong key={index}>{part.slice(2, -2)}</strong> : part);
}

export default function AgentInsight({ text, expanded }: { text: string; expanded: boolean }) {
    return <details className="agent-insight" open={expanded}>
        <summary><span className="agent-insight-icon"><Sparkles size={18}/></span><span><strong>Agent 分析</strong><small>依据任务证据生成的解读与行动建议</small></span><ChevronDown size={16}/></summary>
        <div className="agent-insight-content">{text.split('\n').filter(line => line.trim()).map((line, index) => {
            const heading = /^#{1,6}\s+(.*)/.exec(line);
            return heading ? <h4 key={index}>{inline(heading[1])}</h4> : <p key={index}>{inline(line)}</p>;
        })}</div>
    </details>;
}
