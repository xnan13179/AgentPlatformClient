import { useEffect, useRef, useState } from 'react';
// Narrow panes show fewer assets per page so device names remain readable.
export default function useGraphCapacity() {
    const ref = useRef<HTMLDivElement>(null);
    const [pageSize, setPageSize] = useState(16);
    useEffect(() => {
        if (!ref.current)
            return;
        const observer = new ResizeObserver(([entry]) => {
            setPageSize(entry.contentRect.width < 720 ? 8 : 16);
        });
        observer.observe(ref.current);
        return () => observer.disconnect();
    }, []);
    return { ref, pageSize };
}
