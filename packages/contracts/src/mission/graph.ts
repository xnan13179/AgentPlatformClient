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
    groupKey?: string;
    mac?: string;
    neighborState?: string;
    discoveryMethods?: string[];
    hostnames?: string[];
    vendor?: string;
    observationState?: 'candidate' | 'responded';
    verification?: {
        state: 'no_response' | 'limited' | 'not_checked' | 'responded';
        summary: string;
        evidence?: string;
    };
};
