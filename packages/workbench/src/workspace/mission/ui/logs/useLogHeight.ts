import { useLayoutEffect, useRef, useState } from 'react';

export default function useLogHeight() {
    const ref = useRef<HTMLElement>(null);
    const [requestedHeight, setRequestedHeight] = useState(144);
    const [maxHeight, setMaxHeight] = useState(280);

    useLayoutEffect(() => {
        const element = ref.current;
        if (!element) return;
        // CSS owns responsive sizing. Keep the controls and accessibility values
        // within that rendered limit, including after a window resize.
        const resize = () => {
            const cssMax = Number.parseFloat(window.getComputedStyle(element).maxHeight);
            setMaxHeight(Math.floor(Math.min(280, Number.isFinite(cssMax) ? cssMax : 280)));
        };
        resize();
        const observer = new ResizeObserver(resize);
        observer.observe(element);
        window.addEventListener('resize', resize);
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', resize);
        };
    }, []);

    const minHeight = Math.min(120, maxHeight);
    const height = Math.max(minHeight, Math.min(maxHeight, requestedHeight));
    const setHeight = (nextHeight: number) => {
        setRequestedHeight(Math.max(minHeight, Math.min(maxHeight, nextHeight)));
    };

    return { ref, height, minHeight, maxHeight, setHeight };
}
