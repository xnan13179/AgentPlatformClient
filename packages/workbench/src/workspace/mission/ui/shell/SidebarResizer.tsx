import type { HTMLAttributes } from 'react';
export default function SidebarResizer({ side, width, collapsed = false, handlers }: {
    side: 'left' | 'right';
    width: number;
    collapsed?: boolean;
    handlers: HTMLAttributes<HTMLDivElement>;
}) {
    return <div className={'sidebar-resizer ' + side + '-resizer ' + (collapsed ? 'is-collapsed' : '')} role="separator" aria-label={side === 'left' ? '调整左侧栏宽度' : '调整右侧栏宽度'} aria-orientation="vertical" aria-valuemin={side === 'left' ? 44 : 0} aria-valuemax={side === 'left' ? 360 : 520} aria-valuenow={width} tabIndex={0} {...handlers}/>;
}
