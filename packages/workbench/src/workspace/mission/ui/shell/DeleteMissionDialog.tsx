import { Trash2 } from 'lucide-react';
export default function DeleteMissionDialog({ title, onClose, onConfirm }: {
    title?: string;
    onClose: () => void;
    onConfirm: () => void;
}) {
    return <div className="dialog-backdrop" onKeyDown={e => { if (e.key === 'Escape')
        onClose(); }}><section role="alertdialog" aria-modal="true" aria-labelledby="delete-title" className="delete-dialog"><Trash2 size={24}/><h2 id="delete-title">删除此任务？</h2><p>{title}</p><small>此任务的本地操作和对话记录将被删除。</small><div><button autoFocus onClick={() => onClose()}>取消</button><button className="danger-button" onClick={() => { onConfirm(); }}>确认删除</button></div></section></div>;
}
