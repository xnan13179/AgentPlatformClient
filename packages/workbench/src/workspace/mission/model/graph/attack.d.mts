import type { Investigation, AttackEvent, MissionNode } from '../types';
export function attackGraph(nodes: MissionNode[], investigation?: Investigation): {
    nodes: (MissionNode & {
        external?: boolean;
    })[];
    events: AttackEvent[];
    chainIds: string[];
};
