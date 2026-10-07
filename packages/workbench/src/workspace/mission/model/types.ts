export type MissionNode = {
    id: string;
    name: string;
    ip: string;
    type: string;
    x: number;
    y: number;
    risk: boolean;
    honey: boolean;
    services: string[];
    source: string;
    discoveredBy?: string;
};
export type Operation = {
    id: string;
    index: number;
    stage: string;
    title: string;
    output: string;
    nodeId?: string;
    evidence: string;
    source: string;
    change: {
        node?: MissionNode;
        link?: { id: string; source: string; target: string; label: string; evidence: string };
        patch?: Partial<MissionNode> & { id: string };
    };
};
export type Session = {
    id: string;
    title: string;
    scope: string;
    note: string;
    status: 'draft' | 'running' | 'paused' | 'completed';
    completed: number;
    operations: Operation[];
    messages: {
        id: string;
        role: 'user' | 'assistant';
        text: string;
    }[];
};
