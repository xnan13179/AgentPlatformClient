import { ChevronDown, Sparkles } from 'lucide-react';
import MarkdownContent from '../shared/MarkdownContent';

export default function AgentInsight({ text, expanded }: { text: string; expanded: boolean }) {
    return <details className="agent-insight" open={expanded}>
        <summary><span className="agent-insight-icon"><Sparkles size={18}/></span><span><strong>整体分析</strong></span><ChevronDown size={16}/></summary>
        <div className="agent-insight-content"><MarkdownContent text={text}/></div>
    </details>;
}
