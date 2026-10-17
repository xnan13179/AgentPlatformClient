export type Finding = {
    id: string;
    title: string;
    severity: 'high' | 'medium' | 'low';
    category: string;
    description: string;
    recommendation: string;
    evidence: string;
    status: string;
    verified: boolean;
};
export type Assessment = {
    nodeId: string;
    asset: string;
    ip: string;
    severity: Finding['severity'];
    services: string[];
    summary: string;
    findings: Finding[];
    source: string;
};
