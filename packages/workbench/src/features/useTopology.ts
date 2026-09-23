import {useEffect,useMemo,useState} from 'react';
import {useStored} from '../tasks';
import {initial,layout} from '../data';
import type {Edge} from '../../../contracts/src/network';

// Shared by topology and deployment; 2D/3D consume identical data and selection.
export function useTopology(taskId:string){
 const [snapshot,setSnapshot]=useStored(taskId+'.snapshot',initial),[selected,setSelected]=useStored(taskId+'.selected','web'),[edge,setEdge]=useState<Edge|null>(null),[count,setCount]=useStored(taskId+'.count',0),[scanning,setScanning]=useState(()=>count===0),[layoutMode,setLayoutMode]=useStored(taskId+'.layoutMode','subnet'),[filter,setFilter]=useStored(taskId+'.filter','all');
 const geometry=useMemo(()=>layout(snapshot.nodes,snapshot.edges,layoutMode),[snapshot,layoutMode]);
 useEffect(()=>{if(!scanning)return;const t=setInterval(()=>setCount(c=>Math.min(c+1,snapshot.nodes.length)),480);return()=>clearInterval(t)},[scanning,snapshot]);
 useEffect(()=>{if(count===snapshot.nodes.length)setScanning(false)},[count,snapshot]);
 function startScan(){if(scanning){setScanning(false);return}if(count===snapshot.nodes.length)setCount(0);setScanning(true)}
 return {snapshot,setSnapshot,selected,setSelected,edge,setEdge,count,setCount,scanning,setScanning,layoutMode,setLayoutMode,filter,setFilter,geometry,startScan};
}
