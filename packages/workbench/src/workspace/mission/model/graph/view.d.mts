import type { MissionNode } from '../types';
export type GroupNode = MissionNode & {
    group?: string;
    groupSize?: number;
    external?: boolean;
    groupKey?: string;
};
export type Link = {
    id: string;
    source: string;
    target: string;
    createdBy?: string;
    count?: number;
};
export const GROUP_THRESHOLD: number;
export const PAGE_SIZE: number;
export function bucketKey(node: GroupNode): string;
export function graphView(nodes: GroupNode[], links: Link[], options?: {
    query?: string;
    group?: string;
    page?: number;
    focusIds?: string[];
    pageSize?: number;
    overview?: boolean;
}): {
    nodes: GroupNode[];
    links: Link[];
    pages: number;
    total: number;
    shown?: number;
    directories?: { id: string; label: string; size: number }[];
    grouped: boolean;
    group?: string;
};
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
