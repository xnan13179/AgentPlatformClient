import { ChevronDown, Sparkles } from 'lucide-react';
import MarkdownContent from '../shared/MarkdownContent';

export default function AgentInsight({ text, expanded }: { text: string; expanded: boolean }) {
    return <details className="agent-insight" open={expanded}>
        <summary><span className="agent-insight-icon"><Sparkles size={18}/></span><span><strong>Agent 分析</strong><small>依据任务证据生成的解读与行动建议</small></span><ChevronDown size={16}/></summary>
        <div className="agent-insight-content"><MarkdownContent text={text}/></div>
    </details>;
}
