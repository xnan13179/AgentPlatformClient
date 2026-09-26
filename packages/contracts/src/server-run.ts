import type {ExecutionPlan} from './execution';
export type ObservationBatch = {id:string;source:string;observedAt:string;assetCount:number;linkCount:number;status:'pending'|'running'|'completed'|'failed';attempts:number;summary:string;error:string;mode:'rules'|'siliconflow'};
export type ObservationTopology = {raw:{version:1;demo:boolean;label:string;collectedAt:string;assets:({id:string;ip:string}&Record<string,unknown>)[];neighbors:unknown[];flows:unknown[];arp?:unknown[];fdb?:unknown[]};batches:ObservationBatch[]};
export type ObservationPreview = {revision:number;duplicate:boolean;raw:ObservationTopology['raw']};
export type CollectionRequest={requestId:string;conversationId:string;title:string;targets:string[];ports:number[];timeout:number;analysis:'rules'|'siliconflow';allowExternalAnalysis:boolean};
export type CollectionView={status:'running'|'paused'|'completed'|'partial'|'cancelled';targets:string[];ports:number[];processed:number;results:{target:string;ports:{port:number;status:'open'|'closed'|'timeout'|'error'}[];note:string}[];activeTarget:string|null;analysis:'rules'|'siliconflow';executionPoint:string};
export type ServerRun = {id:string;conversationId:string;title:string;revision:number;createdAt:string;plan:ExecutionPlan;topology?:ObservationTopology;collection?:CollectionView};
export type RemoteBinding = {serverUrl:string;run:ServerRun};
export type RunCommand = {requestId:string;expectedVersion:number;action:'pause'|'resume'|'cancel'|'configure'|'evidence';stepId?:string;choice?:string;reason?:string;evidence?:unknown};
