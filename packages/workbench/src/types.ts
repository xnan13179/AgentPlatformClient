export type Page = 'topology'|'deployment'|'analysis';
export type {Asset,Evidence,Edge,Snapshot,Geometry,TemplateId,Template,Deployment} from '../../contracts/src/network';
export type AttackEvent = {id:string;time:string;title:string;subtitle:string;status:'confirmed'|'inferred'|'honeypot'|'missing';technique:string;source:string;target:string;protocol:string;account:string;evidence:{id:string;kind:string;summary:string;raw:string}[];supports:string[];against:string[];conclusion:string};
export type Message = {id:string;role:'user'|'assistant';text:string;mode:'demo'|'live'|'system';pending?:boolean;context?:string};
export type AIConfig = {configured:boolean;model:string;available:boolean;remember?:boolean;canPersist?:boolean;warning?:string};
export type AIEvent = {id:string;delta?:string;done?:boolean;error?:string};
declare global {interface Window {honeyagent?:{getConfig:()=>Promise<AIConfig>;configure:(v:{key?:string;model:string;remember?:boolean})=>Promise<AIConfig>;clearKey:()=>Promise<AIConfig>;importEnv:(remember:boolean)=>Promise<AIConfig>;models:()=>Promise<string[]>;chat:(v:{id:string;messages:{role:string;content:string}[];context:string})=>Promise<void>;cancel:(id:string)=>Promise<void>;onAI:(fn:(v:AIEvent)=>void)=>()=>void}}}
