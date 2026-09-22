import type {ExecutionPlan} from '../../contracts/src/execution';
export type SavedPlan={serverVersion:number;plan:ExecutionPlan};
export interface PlanRepository{load(id:string):Promise<SavedPlan>;save(id:string,title:string,plan:ExecutionPlan,expectedVersion:number):Promise<SavedPlan>}
export class ControlPlaneClient implements PlanRepository{
 private base:string;
 constructor(base:string,private token:string){const url=new URL(base);if(url.username||url.password||!(url.protocol==='https:'||url.protocol==='http:'&&url.hostname==='127.0.0.1'))throw Error('只允许 HTTPS 或本机 127.0.0.1 的开发服务。');this.base=url.href.replace(/\/$/,'')}
 private async request<T>(path:string,init:RequestInit={}):Promise<T>{const response=await fetch(this.base+path,{...init,signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+this.token,'Content-Type':'application/json',...init.headers}});if(!response.ok){if(response.status===409)throw Error('服务端计划已被修改，请先读取最新版本再保存。');if(response.status===401)throw Error('开发令牌无效或未填写。');if(response.status===404)throw Error('服务端尚无这条计划。');throw Error('服务端请求失败：HTTP '+response.status)}return response.json()}
 load(id:string){return this.request<SavedPlan>('/api/v1/conversations/'+encodeURIComponent(id)+'/plan')}
 async save(id:string,title:string,plan:ExecutionPlan,expectedVersion:number){await this.request('/api/v1/conversations',{method:'POST',body:JSON.stringify({id,title})});return this.request<SavedPlan>('/api/v1/conversations/'+encodeURIComponent(id)+'/plan',{method:'PUT',body:JSON.stringify({plan,expectedVersion})})}
}
