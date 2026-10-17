import type { GroupNode } from './view.mjs';
export function layoutGraph(nodes: GroupNode[], links: {
    source: string;
    target: string;
}[]): GroupNode[];
export function layoutAttack(nodes: GroupNode[], events: {
    sourceNode?: string;
    targetNode?: string;
}[]): GroupNode[];
export function separateProjected<T extends {
    id: string;
    x: number;
    y: number;
}>(points: T[]): T[];
export function boundsOf(points: {
    x: number;
    y: number;
}[], spatial: boolean): {
    x: number;
    y: number;
    width: number;
    height: number;
};
