import type { MissionNode, Investigation } from '../types';
import type { investigationGraph } from './investigations.mjs';
import type { graphView, GroupNode, Link } from './view.mjs';
import type { AttackRouting } from './attack-routes.mjs';
export type Frame = {
    x: number;
    y: number;
    width: number;
    height: number;
};
export type ScenePoint = {
    x: number;
    y: number;
    depth?: number;
};
export function createGraphScene(nodes: MissionNode[], links: Link[], investigation: Investigation | undefined, options: {
    caseId: string;
    chainOnly: boolean;
    query: string;
    group: string;
    page: number;
    pageSize: number;
    overview?: boolean;
    view: '2d' | '3d';
    yaw: number;
}): {
    story: ReturnType<typeof investigationGraph>;
    graph: ReturnType<typeof graphView>;
    scene: GroupNode[];
    positions: Map<string, ScenePoint>;
    routing: AttackRouting;
    frame: Frame;
    spatial: boolean;
};
