import { useRef, useState, type PointerEvent } from 'react';
import type { Frame } from '../../../model/graph/scene.mjs';
export default function useGraphCamera() {
    const [view, setView] = useState<'2d' | '3d'>('3d');
    const [zoom, setZoom] = useState(1), [pan, setPan] = useState({ x: 0, y: 0 }), [yaw, setYaw] = useState(-.25);
    const [dragging,setDragging]=useState(false);
    const drag = useRef<{
        x: number;
        y: number;
        px: number;
        py: number;
        yaw: number;
        rotate:boolean;
    } | null>(null);
    function reset() { setZoom(1); setPan({ x: 0, y: 0 }); setYaw(-.25); }
    function viewport(frame: Frame): Frame {
        return { x: pan.x + frame.x + frame.width * (1 - 1 / zoom) / 2, y: pan.y + frame.y + frame.height * (1 - 1 / zoom) / 2, width: frame.width / zoom, height: frame.height / zoom };
    }
    function begin(event: PointerEvent<SVGSVGElement>) {
        if(event.button!==0)return;
        if ((event.target as Element).closest('[data-node],[data-edge],.attack-route'))
            return;
        drag.current = { x: event.clientX, y: event.clientY, px: pan.x, py: pan.y, yaw,rotate:view==='3d'&&event.altKey };
        setDragging(true);
        event.currentTarget.setPointerCapture(event.pointerId);
    }
    function move(event: PointerEvent<SVGSVGElement>, frame: Frame) {
        if (!drag.current)
            return;
        if (drag.current.rotate) {
            setYaw(drag.current.yaw + (event.clientX - drag.current.x) * .005);
            return;
        }
        const bounds = event.currentTarget.getBoundingClientRect();
        const scale = Math.min(bounds.width / frame.width, bounds.height / frame.height);
        setPan({ x: drag.current.px - (event.clientX - drag.current.x) / scale, y: drag.current.py - (event.clientY - drag.current.y) / scale });
    }
    function end(event?:PointerEvent<SVGSVGElement>){drag.current=null;setDragging(false);if(event?.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);}
    return { view, zoom, yaw, dragging, viewport, reset, begin, move, end,
        changeView: (value: '2d' | '3d') => { setView(value); reset(); },
        changeZoom: (amount: number) => setZoom(value => Math.max(.45, Math.min(4, value + amount))) };
}
