export type HoneyDeployment = {
    id: string;
    nodeId: string;
    asset: string;
    ip: string;
    name: string;
    kind: string;
    file?: string;
    path?: string;
    template?: string;
    status: string;
    source: string;
    verified: boolean;
    sensors: string[];
    policy?: string;
    evidence?: string;
    parameters?: {
        name: string;
        value: string;
    }[];
};
