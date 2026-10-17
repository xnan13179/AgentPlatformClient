import type { AttackEvent } from '../types';
type Point = {
    x: number;
    y: number;
};
export type AttackRoute = {
    event: AttackEvent & {
        investigationId?: string;
        attackColor?: string;
    };
    local: boolean;
    path: string;
    leader?: string;
    badge: Point & {
        width: number;
        height: number;
    };
};
export type AttackRouting = {
    routes: AttackRoute[];
    branches: {
        id: string;
        panel: Point & {
            width: number;
            height: number;
            direction: number;
        };
        path: string;
    }[];
    bounds: Point[];
};
export function attackRoutes(events: AttackEvent[], positions: Map<string, Point>, spatial: boolean): AttackRouting;
