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
    coverage?: 'inventory' | 'tcp-exposure' | 'host-baseline' | 'service-baseline';
    checks?: { id: string; title: string; status: 'pass' | 'review' | 'unknown'; detail: string; recommendation: string; evidence: string }[];
    nodeId: string;
    asset: string;
    ip: string;
    severity: Finding['severity'] | 'unknown';
    services: string[];
    summary: string;
    findings: Finding[];
    source: string;
};
