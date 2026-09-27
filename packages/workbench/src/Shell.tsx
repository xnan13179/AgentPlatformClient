import {useCallback,useEffect,useState} from 'react';
import Workspace from './App';
import {TaskRail,newTask,useStored,deleteTaskStorage} from './tasks';
import type {Task} from './tasks';
export default function Shell(){
 const [tasks,setTasks]=useStored<Task[]>('tasks',[newTask()]);
 const [active,setActive]=useStored('active',tasks[0]?.id||'');
 const [statuses,setStatuses]=useState<Record<string,string>>({}),[storageError,setStorageError]=useState(false);
 const status=useCallback((id:string,value:string)=>setStatuses(s=>s[id]===value?s:{...s,[id]:value}),[]);
 useEffect(()=>{const fn=()=>setStorageError(true);window.addEventListener('task-storage-error',fn);return()=>window.removeEventListener('task-storage-error',fn)},[]);
 const selected=tasks.some(t=>t.id===active)?active:tasks[0]?.id;
 function create(){const task=newTask();setTasks(t=>[task,...t]);setActive(task.id)}
 function remove(id:string){const remaining=tasks.filter(t=>t.id!==id);if(!remaining.length)remaining.push(newTask());setTasks(remaining);if(id===selected)setActive(remaining[0].id);deleteTaskStorage(id)}
 return <>{storageError&&<div className="storage-error" role="alert">本机存储空间不足，最新记录未保存。请导出报告并清理不需要的任务。</div>}{tasks.map(task=><div key={task.id} hidden={task.id!==selected}><Workspace task={task} active={task.id===selected} onStatus={status} taskRail={<TaskRail tasks={tasks} active={selected} statuses={statuses} onNew={create} onSelect={setActive} onRename={(id,title)=>setTasks(all=>all.map(t=>t.id===id?{...t,title}:t))} onDelete={remove}/>}/></div>)}</>
}
