type Node = { type: string; value?: string; children?: Node[] };

/** Repair model-padded bold, including inline code between delimiters; fenced/code content stays literal. */
export default function modelEmphasis() {
    return (root: Node) => {
        function visit(parent: Node) {
            if (!parent.children || ['code', 'inlineCode', 'html'].includes(parent.type)) return;
            for (const child of parent.children) visit(child);
            if (!['paragraph', 'heading', 'tableCell'].includes(parent.type)) return;
            const result: Node[] = [];
            let pending: Node[] | undefined;
            const append = (node: Node) => (pending ?? result).push(node);
            for (const child of parent.children) {
                if (child.type !== 'text' || !child.value?.includes('**')) { append(child); continue; }
                const parts = child.value.split('**');
                parts.forEach((value, index) => {
                    if (value) append({ type: 'text', value });
                    if (index === parts.length - 1) return;
                    if (!pending) { pending = []; return; }
                    const first = pending[0], last = pending.at(-1);
                    if (first?.type === 'text') first.value = first.value?.trimStart();
                    if (last?.type === 'text') last.value = last.value?.trimEnd();
                    if (pending.some(node => node.type !== 'text' || node.value)) result.push({ type: 'strong', children: pending });
                    else result.push({ type: 'text', value: '****' });
                    pending = undefined;
                });
            }
            if (pending) result.push({ type: 'text', value: '**' }, ...pending);
            parent.children = result;
        }
        visit(root);
    };
}
