export type AttackEndpoint = {
    id: string;
    name: string;
    ip: string;
    type: string;
};
export type AttackEvent = {
    id: string;
    time: string;
    title: string;
    asset: string;
    sourceNode?: string;
    targetNode?: string;
    sourceAddress?: string;
    destinationAddress?: string;
    sourceName?: string;
    targetName?: string;
    sequence?: number;
    offsetSeconds?: number;
    action?: string;
    behavior?: string;
    toolId?: string;
    protocol?: string;
    detail: string;
    evidence: string;
    certainty: string;
};
export type AttackTool = {
    id: string;
    name: string;
    category: string;
    description: string;
    evidence: string;
};
export type AttackBehavior = {
    id: string;
    title: string;
    sequence: number;
    eventIds: string[];
    description: string;
};
export type Investigation = {
    incidents?: Investigation[];
    color?: string;
    id?: string;
    title?: string;
    source: string;
    origin?: AttackEndpoint;
    destination?: AttackEndpoint;
    tools?: AttackTool[];
    behaviors?: AttackBehavior[];
    summary: string;
    chain: AttackEvent[];
    attribution: null | {
        conclusion: string;
        confidence: string;
        clues: string[];
        gaps: string[];
        evidence: string[];
    };
    family: null | {
        conclusion: string;
        category: string;
        confidence: string;
        traits: string[];
        gaps: string[];
        evidence: string[];
    };
};
