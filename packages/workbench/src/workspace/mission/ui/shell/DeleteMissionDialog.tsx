import { Trash2 } from 'lucide-react';
import { useState } from 'react';
export default function DeleteMissionDialog({ title, onClose, onConfirm }: {
    title?: string;
    onClose: () => void;
    onConfirm: () => Promise<void>;
}) {
    const [busy, setBusy] = useState(false), [error, setError] = useState('');
    async function confirm() {
        if (busy) return;
        setBusy(true); setError('');
        try { await onConfirm(); }
        catch (err) { setError((err as Error).message); }
        finally { setBusy(false); }
    }
    return <div className="dialog-backdrop" onKeyDown={e => { if (e.key === 'Escape' && !busy) onClose(); }}>
        <section role="alertdialog" aria-modal="true" aria-busy={busy} aria-labelledby="delete-title" className="delete-dialog">
            <Trash2 size={24}/><h2 id="delete-title">删除此任务？</h2><p>{title}</p>
            <small>删除后无法恢复。</small>
            {error && <p role="alert">{error}</p>}
            <div><button autoFocus disabled={busy} onClick={() => onClose()}>取消</button>
                <button className="danger-button" disabled={busy} onClick={() => { void confirm(); }}>{busy ? '正在删除…' : '确认删除'}</button></div>
        </section>
    </div>;
}
