import { useRef, useState, type CSSProperties, type PointerEvent, type KeyboardEvent } from 'react';
export default function usePanelLayout(ready: boolean) {
    const [inspector, setInspector] = useState(true), [rail, setRail] = useState(true);
    const [railWidth, setRailWidth] = useState(224), [inspectorWidth, setInspectorWidth] = useState(332);
    const resize = useRef<{
        side: 'left' | 'right';
        x: number;
        width: number;
    } | null>(null);
    function startResize(side: 'left' | 'right', e: PointerEvent<HTMLDivElement>) {
        if (e.button !== 0)
            return;
        e.preventDefault();
        resize.current = { side, x: e.clientX, width: side === 'left' ? (rail ? railWidth : 44) : (inspector ? inspectorWidth : 0) };
        e.currentTarget.setPointerCapture(e.pointerId);
    }
    function moveResize(e: PointerEvent<HTMLDivElement>) {
        if (!resize.current)
            return;
        const { side, x, width } = resize.current;
        const next = width + (e.clientX - x) * (side === 'left' ? 1 : -1);
        const other = side === 'left' ? (inspector && ready ? inspectorWidth : 0) : (rail ? railWidth : 44);
        const max = Math.max(side === 'left' ? 180 : 280, Math.min(side === 'left' ? 360 : 520, window.innerWidth - other - 360));
        if (side === 'left') {
            setRail(next >= 145);
            if (next >= 145)
                setRailWidth(Math.min(max, Math.max(160, next)));
        }
        else {
            setInspector(next >= 220);
            if (next >= 220)
                setInspectorWidth(Math.min(max, Math.max(280, next)));
        }
    }
    function endResize(e: PointerEvent<HTMLDivElement>) { resize.current = null; if (e.currentTarget.hasPointerCapture(e.pointerId))
        e.currentTarget.releasePointerCapture(e.pointerId); }
    const shellStyle = { '--rail-width': (rail ? railWidth : 44) + 'px', '--inspector-width': inspectorWidth + 'px' } as CSSProperties;
    function keyResize(side: 'left' | 'right', event: KeyboardEvent<HTMLDivElement>) {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key))
            return;
        event.preventDefault();
        if (side === 'left') {
            if (event.key === 'Home' || (event.key === 'ArrowLeft' && railWidth <= 180))
                setRail(false);
            else {
                setRail(true);
                setRailWidth(event.key === 'End' ? 224 : Math.min(360, Math.max(160, (rail ? railWidth : 140) + (event.key === 'ArrowRight' ? 20 : -20))));
            }
        }
        else {
            if (event.key === 'Home' || (event.key === 'ArrowRight' && inspectorWidth <= 280))
                setInspector(false);
            else {
                setInspector(true);
                setInspectorWidth(event.key === 'End' ? 332 : Math.min(520, Math.max(280, (inspector ? inspectorWidth : 260) + (event.key === 'ArrowLeft' ? 20 : -20))));
            }
        }
    }
    const separator = (side: 'left' | 'right') => ({
        onPointerDown: (event: PointerEvent<HTMLDivElement>) => startResize(side, event),
        onPointerMove: moveResize, onPointerUp: endResize, onPointerCancel: endResize,
        onLostPointerCapture: () => { resize.current = null; }, onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => keyResize(side, event),
    });
    return { rail, setRail, railWidth, inspector, setInspector, inspectorWidth, shellStyle, separator };
}
