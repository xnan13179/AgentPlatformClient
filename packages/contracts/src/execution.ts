export type ExecutionMode='automatic'|'collaborative';
export type StepChoice='agent'|'manual'|'reuse'|'skip';
export type StepStatus='pending'|'running'|'waiting_manual'|'completed'|'reused'|'skipped'|'reported'|'failed';
export type RunStatus='draft'|'running'|'paused'|'waiting_manual'|'completed'|'cancelled';
export type PlanStep={id:string;title:string;dependsOn:string[];choice:StepChoice;status:StepStatus;elapsed:number;reason:string;evidenceId?:string};
export type EvidenceInput={id:string;kind:string;targets:string[];observedAt:string;source:string;summary:string;records:Record<string,unknown>[];origin:'imported'|'manual';verified:false};
export type PlanEvent={id:string;sequence:number;type:string;stepId?:string;at:string;text:string};
export type ExecutionPlan={schemaVersion:1;id:string;version:number;mode:ExecutionMode;status:RunStatus;scope:string[];duration:number;elapsed:number;startedAt:string;steps:PlanStep[];evidence:EvidenceInput[];events:PlanEvent[];executor:'demo'|'tcp-connect'|'windows-local'|'windows-agent'};
