export type Finding = {id:string; title:string; severity:'high'|'medium'|'low'; category:string; description:string; recommendation:string; evidence:string; status:string; verified:boolean};
export type Assessment = {nodeId:string; asset:string; ip:string; severity:Finding['severity']; services:string[]; summary:string; findings:Finding[]; source:string};
export type AttackEndpoint = {id:string;name:string;ip:string;type:string};
export type AttackEvent = {id:string;time:string;title:string;asset:string;sourceNode?:string;targetNode?:string;sourceAddress?:string;destinationAddress?:string;sourceName?:string;targetName?:string;sequence?:number;offsetSeconds?:number;action?:string;behavior?:string;toolId?:string;protocol?:string;detail:string;evidence:string;certainty:string};
export type AttackTool = {id:string;name:string;category:string;description:string;evidence:string};
export type AttackBehavior = {id:string;title:string;sequence:number;eventIds:string[];description:string};
export type Investigation = {id?:string;title?:string;source:string;origin?:AttackEndpoint;destination?:AttackEndpoint;tools?:AttackTool[];behaviors?:AttackBehavior[];summary:string;chain:AttackEvent[];attribution:null|{conclusion:string;confidence:string;clues:string[];gaps:string[];evidence:string[]};family:null|{conclusion:string;category:string;confidence:string;traits:string[];gaps:string[];evidence:string[]}};
export type HoneyDeployment = {id:string;nodeId:string;asset:string;ip:string;name:string;kind:string;file?:string;path?:string;template?:string;status:string;source:string;verified:boolean;sensors:string[];policy?:string;evidence?:string;parameters?:{name:string;value:string}[]};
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
    deployment?: HoneyDeployment;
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
