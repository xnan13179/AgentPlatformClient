import type { Operation } from './mission/session';

export type LocalAgentRequest = {
    requestId: string;
    scope: string;
    mode: 'local' | 'tcp' | 'chat' | 'network';
    ports?: number[];
    udpPorts?: number[];
    reverseDns?: boolean;
    timeout?: number;
    approved: boolean;
    analyze: boolean;
    extended?: boolean;
    note: string;
    agentIds?: string[];
    useAgentNetwork?: boolean;
    useAgentAddress?: boolean;
};
export type CollectionAgent = {
    id: string; name: string; siteId: string; networkId: string; online: boolean; lastSeen: string | null;
    allowedScopes: string[]; network?: LocalAgentStatus['network']; networkTools?: LocalAgentStatus['networkTools'];
    scopeSource?: 'agent-interfaces';
};
export type LocalAgentStatus = {
    schemaVersion: 1;
    name: string;
    version: string;
    model: string;
    modelConfigured: boolean;
    execution?: { os: string; elevated: boolean; privilege: string; policy: string };
    capabilities: string[];
    agents?: CollectionAgent[];
    networkTools?: { id: string; module: string; name: string; available: boolean; reason?: string }[];
    network?: { available: boolean; reason?: string; maxAddresses?: number; batchSize?: number; interfaces: { name: string; ip: string; cidr: string; prefix: number; defaultRoute: boolean; addresses: number; scanAllowed: boolean }[] };
};
export type LocalAgentRun = {
    id: string;
    revision: number;
    status: 'running' | 'paused' | 'completed' | 'partial' | 'cancelled' | 'failed';
    request: LocalAgentRequest;
    operations: Operation[];
    evidence: { id: string; observedAt: string; method: string; record: Record<string, unknown> }[];
    processed: number;
    total: number;
    summary: string;
    error: string;
    retryable?: boolean;
    parentRunId?: string;
    agentId?: string;
    siteId?: string;
    networkId?: string;
    siteName?: string;
    agentAddress?: string;
    agentNetwork?: string;
    dispatchState?: string;
    relatedRuns?: LocalAgentRun[];
    phase?: 'planning' | 'queued' | 'collecting' | 'analysis' | 'finished';
    progress?: { tool: string; label: string; completed: number; total: number; scope: string };
};
export type LocalAgentPort = {
    status(): Promise<LocalAgentStatus>;
    start(request: LocalAgentRequest): Promise<LocalAgentRun>;
    get(id: string): Promise<LocalAgentRun>;
    list?(): Promise<{ runs: LocalAgentRun[] }>;
    command(id: string, action: 'pause' | 'resume' | 'cancel'): Promise<LocalAgentRun>;
    chat(id: string, question: string, context?: string): Promise<{ text: string; run?: LocalAgentRun; startedRuns?: LocalAgentRun[] }>;
};
