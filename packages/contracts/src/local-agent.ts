import type { Operation } from './mission/session';

export type LocalAgentRequest = {
    requestId: string;
    scope: string;
    mode: 'local' | 'tcp' | 'chat';
    ports: number[];
    timeout: number;
    approved: boolean;
    analyze: boolean;
    extended?: boolean;
    note: string;
};
export type LocalAgentStatus = {
    schemaVersion: 1;
    name: string;
    version: string;
    model: string;
    modelConfigured: boolean;
    capabilities: string[];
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
};
export type LocalAgentPort = {
    status(): Promise<LocalAgentStatus>;
    start(request: LocalAgentRequest): Promise<LocalAgentRun>;
    get(id: string): Promise<LocalAgentRun>;
    command(id: string, action: 'pause' | 'resume' | 'cancel'): Promise<LocalAgentRun>;
    chat(id: string, question: string): Promise<{ text: string }>;
};
