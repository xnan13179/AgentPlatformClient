import type { MissionNode } from './graph';
import type { Assessment } from './assessment';
import type { HoneyDeployment } from './honey';
import type { Investigation } from './investigation';
import type { AgentInteraction, AgentState, DiscoveryReport } from '../local-agent';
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
    result?: {
        status: string;
        summary: string;
        facts: { label: string; value: string }[];
        observations: string[];
        limitations: string[];
    };
    change: {
        node?: MissionNode;
        link?: {
            id: string;
            source: string;
            target: string;
            label: string;
            evidence: string;
        };
        patch?: Partial<MissionNode> & {
            id: string;
        };
    };
};
export type Session = {
    remote?: {
        interaction?: AgentInteraction;
        agentState?: AgentState;
        discoveryReport?: DiscoveryReport;
        runId: string;
        revision: number;
        status: 'running' | 'paused' | 'completed' | 'partial' | 'cancelled' | 'failed';
        processed: number;
        total: number;
        analyze: boolean;
        error?: string;
        waitingReason?: string;
        retryable?: boolean;
        phase?: 'planning' | 'queued' | 'collecting' | 'analysis' | 'finished';
        agentId?: string;
        siteId?: string;
        siteName?: string;
        dispatchState?: string;
        mode?: 'local' | 'tcp' | 'chat' | 'network';
        external?: boolean;
        hostname?: string;
        scheme?: 'http' | 'https';
        urlPort?: number;
        selectedTools?: string[];
        executedTools?: { tool: string; status: string }[];
        progress?: { tool: string; label: string; completed: number; total: number; scope: string };
    };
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
