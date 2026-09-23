import type {ExecutionPlan} from './execution';
export type ServerRun = {id:string;conversationId:string;title:string;revision:number;createdAt:string;plan:ExecutionPlan};
export type RemoteBinding = {serverUrl:string;run:ServerRun};
export type RunCommand = {requestId:string;expectedVersion:number;action:'pause'|'resume'|'cancel'|'configure'|'evidence';stepId?:string;choice?:string;reason?:string;evidence?:unknown};
