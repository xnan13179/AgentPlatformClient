import {browserOnly} from './runtime';
import {useEffect,useState} from 'react';
import type {Dispatch,SetStateAction} from 'react';
import type {Snapshot} from '../../contracts/src/network';
import {Plus,MessageSquare,Trash2,Check,X} from 'lucide-react';
export type Task={id:string;title:string;createdAt:string;kind?:'topology'|'deployment';sourceTaskId?:string;sourceTitle?:string};
export const newTask=():Task=>({id:crypto.randomUUID(),title:'内网体检 · '+new Date().toLocaleTimeString('zh-CN',{hour12:false}),createdAt:new Date().toISOString(),kind:'topology'});
export const newDeploymentTask=(source:Task,title?:string):Task=>({id:crypto.randomUUID(),title:title?.trim()||'蜜点部署 · '+new Date().toLocaleTimeString('zh-CN',{hour12:false}),createdAt:new Date().toISOString(),kind:'deployment',sourceTaskId:source.sourceTaskId??source.id,sourceTitle:source.sourceTitle??source.title});
const prefix=browserOnly?'honeyagent.web.v1.':'honeyagent.v3.';
export function readStored<T>(key:string,fallback:T):T {try{const raw=localStorage.getItem(prefix+key);return raw===null?fallback:JSON.parse(raw)}catch{return fallback}}
export function saveTaskSnapshot(id:string,snapshot:Snapshot){try{localStorage.setItem(prefix+id+'.snapshot',JSON.stringify(snapshot));return true}catch{window.dispatchEvent(new Event('task-storage-error'));return false}}
export function clearLegacyDeploymentStorage(id:string){for(const field of ['instances','draft','chosenTemplate','showRecommendations','logs','deployment.rightView'])localStorage.removeItem(prefix+id+'.'+field)}
export function useStored<T>(key:string,initial:T,restore?:(v:T)=>T,persist=true):[T,Dispatch<SetStateAction<T>>]{
 const [value,setValue]=useState<T>(()=>{const saved=persist?readStored(key,initial):initial;return restore?restore(saved):saved});
 useEffect(()=>{if(!persist)return;try{localStorage.setItem(prefix+key,JSON.stringify(value))}catch{window.dispatchEvent(new Event('task-storage-error'))}},[key,value,persist]);
 return [value,setValue];
}
export function deleteTaskStorage(id:string){Object.keys(localStorage).filter(k=>k.startsWith(prefix+id+'.')).forEach(k=>localStorage.removeItem(k));}
export function TaskRail({tasks,active,statuses,onSelect,onNew,onRename,onDelete,kind='topology'}:{tasks:Task[];active:string;statuses:Record<string,string>;onSelect:(id:string)=>void;onNew:()=>void;onRename:(id:string,title:string)=>void;onDelete:(id:string)=>void;kind?:'topology'|'deployment'}){
 const [editing,setEditing]=useState(''),[name,setName]=useState(''),[removing,setRemoving]=useState('');
 return <section className="task-rail"><button className="new-task" onClick={onNew}><Plus size={16}/>{kind==='deployment'?'新建部署任务':'新建体检任务'}</button><div className="nav-caption">{kind==='deployment'?'蜜点部署任务':'内网体检任务'} <span>{tasks.length}</span></div><div className="task-list">{tasks.map(t=><div className={'task-entry '+(t.id===active?'active':'')} key={t.id}>{editing===t.id?<form onSubmit={e=>{e.preventDefault();onRename(t.id,name.trim()||t.title);setEditing('')}}><input autoFocus aria-label="任务名称" maxLength={40} value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')setEditing('')}}/><button aria-label="保存任务名称"><Check size={13}/></button></form>:<button className="task-select" onClick={()=>onSelect(t.id)} onDoubleClick={()=>{setEditing(t.id);setName(t.title)}} title="双击重命名"><MessageSquare size={14}/><span>{t.title}<small>{statuses[t.id]||'待开始'} · {new Date(t.createdAt).toLocaleDateString('zh-CN',{month:'2-digit',day:'2-digit'})}</small></span></button>}<button className="task-delete" aria-label={'删除任务 '+t.title} onClick={()=>setRemoving(t.id)}><Trash2 size={12}/></button>{removing===t.id&&<div className="task-delete-confirm"><span>删除本机记录？服务端任务不会取消。</span><button aria-label="确认删除任务" onClick={()=>{onDelete(t.id);setRemoving('')}}><Check size={13}/></button><button aria-label="取消删除任务" onClick={()=>setRemoving('')}><X size={13}/></button></div>}</div>)}</div><small className="task-storage-note">本机保存 · 双击任务重命名</small></section>
}
