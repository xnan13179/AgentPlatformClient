import { useState } from 'react';
import { MessageCircleQuestion } from 'lucide-react';
import type { AgentInteraction } from '../../../../../../contracts/src/local-agent';

export default function AgentQuestion({ question, busy, onAnswer }: {
    question: AgentInteraction;
    busy: boolean;
    onAnswer: (answer: string) => Promise<void>;
}) {
    const [answer, setAnswer] = useState(''), [error, setError] = useState('');
    async function submit(value = answer) {
        if (busy || !value.trim()) return;
        setAnswer(value); setError('');
        try { await onAnswer(value); }
        catch (err) { setError((err as Error).message); }
    }
    return <form className="agent-question" aria-label="智能体需要补充信息" onSubmit={event => { event.preventDefault(); void submit(); }}>
        <strong><MessageCircleQuestion size={16}/>需要你补充</strong>
        <p>{question.question}</p>
        {!!question.options?.length && <div className="agent-question-options">{question.options.map(option => <button type="button" key={option} disabled={busy} onClick={() => { void submit(option); }}>{option}</button>)}</div>}
        <textarea aria-label="补充信息" value={answer} maxLength={4000} rows={2} disabled={busy} onChange={event => setAnswer(event.target.value)} placeholder="输入回答…"/>
        {error && <p className="agent-question-error" role="alert">{error}</p>}
        <button className="agent-question-submit" type="submit" disabled={busy || !answer.trim()}>{busy ? '正在提交…' : '回答并继续'}</button>
    </form>;
}
