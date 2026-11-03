import { FileSearch } from 'lucide-react';
import MarkdownContent from '../shared/MarkdownContent';

export default function MessageContent({ text, assistant }: { text: string; assistant: boolean }) {
    // Legacy local summaries use explicit field/evidence lines; preserve their affordances.
    const structured = /^(类型|服务|发现记录|输入|地址|状态|来源|证据)：/m.test(text) || /^以上来自/m.test(text);
    if (!structured) return <MarkdownContent text={text}/>;
    const lines = text.split('\n');
    const body: string[] = [];
    const details: { kind: string; text: string }[] = [];
    for (const line of lines) {
        if (line.startsWith('以上来自')) details.push({ kind: 'source', text: line });
        else if (line.startsWith('证据：')) details.push({ kind: 'evidence', text: line.slice(3) });
        else body.push(line);
    }
    const hasMarkdown = /\*\*|^#{1,6}\s|^\s*[-*]\s|^\s*\d+[.)]\s|```/m.test(body.join('\n'));
    return <>{hasMarkdown ? <MarkdownContent text={body.join('\n')}/> : body.filter(Boolean).map((line, index) => {
        const field = /^(类型|服务|发现记录|输入|地址|状态|来源)：(.*)$/.exec(line);
        if (field) return <p key={index} className="message-field"><strong>{field[1]}</strong><span>{field[2]}</span></p>;
        return assistant && index === 0 && body.length > 1 ? <h3 key={index} className="message-heading">{line}</h3> : <p key={index}>{line}</p>;
    })}{details.map((item, index) => item.kind === 'source'
        ? <details key={index} className="message-source"><summary>数据来源</summary><p>{item.text}</p></details>
        : <details key={index} className="message-evidence"><summary><FileSearch size={14}/>查看引用证据</summary><code>{item.text}</code></details>)}</>;
}
