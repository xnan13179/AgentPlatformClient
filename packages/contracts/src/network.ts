export type Asset = {id:string;name:string;ip:string;subnet:string;type:string;managed:boolean;risk:boolean;ports:number[];os:string;mac?:string;index:number};
export type Evidence = {source:string;ref:string;time:string;detail:string};
export type Edge = {id:string;source:string;target:string;kind:'physical'|'inferred'|'communication';confidence:string;evidence:Evidence[]};
export type Snapshot = {nodes:Asset[];edges:Edge[];warnings:string[];isolated:string[];label:string;collectedAt:string;demo:boolean};
export type Geometry = {positions:Record<string,{x:number;y:number}>;zones:{x:number;y:number;width:number;height:number;label:string}[];width:number;height:number};
export type TemplateId = 'ssh'|'web'|'database'|'file'|'credential'|'custom';
export type Template = {id:TemplateId;name:string;subtitle:string;port:number;image:string;icon:string};
export type Deployment = {id:string;host:string;template:TemplateId;ip:string;port:number;image:string;level:'低交互'|'中交互'|'高交互';status:'draft'|'deploying'|'running'|'failed';createdAt:string};
