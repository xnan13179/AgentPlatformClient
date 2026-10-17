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
};
