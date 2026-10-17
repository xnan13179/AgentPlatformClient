import { useEffect, useRef } from 'react';
// Only the floating chain window is dismissible. Other graph actions still receive clicks.
export default function useOutsideDismiss(enabled: boolean, onClose?: () => void) {
    const ref = useRef<HTMLElement>(null);
    useEffect(() => {
        if (!enabled)
            return;
        const dismiss = (event: PointerEvent) => {
            const target = event.target;
            if (!(target instanceof Element) || ref.current?.contains(target))
                return;
            if (target.closest('.attack-route,.attack-alert,.graph-investigation-picker'))
                return;
            onClose?.();
        };
        document.addEventListener('pointerdown', dismiss, true);
        return () => document.removeEventListener('pointerdown', dismiss, true);
    }, [enabled, onClose]);
    return ref;
}
