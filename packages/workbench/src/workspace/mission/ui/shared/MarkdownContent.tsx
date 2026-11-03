import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import modelEmphasis from './model-emphasis';
import './markdown.css';

/** A single renderer for model text. HTML and remote media never execute or load. */
export default function MarkdownContent({ text }: { text: string }) {
    return <div className="agent-markdown"><Markdown remarkPlugins={[remarkGfm, modelEmphasis]} skipHtml components={{
        h1: ({ children }) => <h3>{children}</h3>,
        h2: ({ children }) => <h3>{children}</h3>,
        h3: ({ children }) => <h4>{children}</h4>,
        img: ({ alt }) => <span>{alt}</span>,
        a: ({ href, children }) => href && /^https?:\/\//i.test(href)
            ? <a href={href} target="_blank" rel="noreferrer noopener">{children}</a> : <span>{children}</span>,
        table: ({ children }) => <div className="markdown-table"><table>{children}</table></div>
    }}>{text}</Markdown></div>;
}
