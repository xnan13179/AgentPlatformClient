export type Finding = {id:string; title:string; severity:'high'|'medium'|'low'; category:string; description:string; recommendation:string; evidence:string; status:string; verified:boolean};
export type Assessment = {nodeId:string; asset:string; ip:string; severity:Finding['severity']; services:string[]; summary:string; findings:Finding[]; source:string};
export type Investigation = {source:string; summary:string; chain:{id:string; time:string; title:string; asset:string; sourceNode?:string; targetNode?:string; sourceAddress?:string; destinationAddress?:string; detail:string; evidence:string; certainty:string}[]; attribution:null|{conclusion:string; confidence:string; clues:string[]; gaps:string[]; evidence:string[]}; family:null|{conclusion:string; category:string; confidence:string; traits:string[]; gaps:string[]; evidence:string[]}};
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
    completedAt?: string;
    assessment?: Assessment;
    investigation?: Investigation;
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
    awaitingApproval?: boolean;
    executionLimit?: number;
    runAll?: boolean;
    operations: Operation[];
    messages: {
        id: string;
        role: 'user' | 'assistant';
        kind?: 'result';
        text: string;
    }[];
};
