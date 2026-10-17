import type { Investigation, AttackEvent, MissionNode } from '../types';
export type InvestigationEvent = AttackEvent & {
    investigationId?: string;
    attackColor: string;
};
export type ChainMembership = {
    id?: string;
    title?: string;
    color: string;
};
export function investigationCases(value?: Investigation): Investigation[];
export function investigationGraph(nodes: MissionNode[], value?: Investigation, caseId?: string): {
    nodes: (MissionNode & {
        external?: boolean;
    })[];
    events: InvestigationEvent[];
    chainIds: string[];
    membership: Map<string, ChainMembership[]>;
    cases: Investigation[];
    active?: Investigation;
};
