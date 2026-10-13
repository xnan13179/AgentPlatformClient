// Bounded graph projection. All source nodes/links remain untouched.
export const GROUP_THRESHOLD = 32;
export const PAGE_SIZE = 16;
export function graphView(nodes, links, { query = '', group = '', page = 0, focusIds = [], pageSize = PAGE_SIZE } = {}) {
  const capacity = Math.max(1,Math.min(PAGE_SIZE,Math.floor(pageSize)||PAGE_SIZE));
  const focusSet = new Set(focusIds.slice(0,32));
  const text = query.trim().toLowerCase();
  const matching = nodes.filter(n => !text || [n.name,n.ip,n.type].some(v=>v?.toLowerCase().includes(text)));
  const ids = new Set(matching.map(n=>n.id));
  if (nodes.length <= GROUP_THRESHOLD && !group) return {nodes:matching,links:links.filter(l=>ids.has(l.source)&&ids.has(l.target)),pages:1,total:matching.length,grouped:false};
  const key = n => n.groupKey ?? (n.external ? '外部事件端点' : n.ip?.split('.').slice(0,3).join('.')+'.0/24 · '+n.type);
  const buckets = new Map(); for (const n of matching) {const k=key(n);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(n);}
  const groups = [...buckets].sort(([a],[b])=>a.localeCompare(b));
  const selected = group ? (buckets.get(group)??[]) : groups;
  const pages=Math.max(1,Math.ceil(selected.length/capacity));
  const offset=Math.min(Math.max(0,page),pages-1)*capacity;
  const output=[], mapping=new Map();
  if(group) {for(const n of selected.slice(offset,offset+capacity)){output.push(n);mapping.set(n.id,n.id);}}
  else {
  for(const n of matching.filter(n=>focusSet.has(n.id))){output.push(n);mapping.set(n.id,n.id);}
  for(const [k,members] of groups.slice(offset,offset+capacity)) {
    const remaining=members.filter(n=>!focusSet.has(n.id));
    if(remaining.length===1){output.push(remaining[0]);mapping.set(remaining[0].id,remaining[0].id);}
    else if(remaining.length){const id='group:'+k;output.push({id,name:remaining[0].type+'分组',ip:k,type:remaining[0].type,group:k,groupSize:remaining.length,risk:remaining.some(n=>n.risk),honey:remaining.some(n=>n.honey),services:[],source:'资产分组',x:0,y:0});for(const n of remaining)mapping.set(n.id,id);}
  }
  }
  const joined=new Map();for(const l of links){const a=mapping.get(l.source),b=mapping.get(l.target);if(!a||!b||a===b)continue;const id=[a,b].sort().join('|');if(joined.has(id))joined.get(id).count++;else joined.set(id,{...l,id,source:a,target:b,count:1});}
  return {nodes:output,links:[...joined.values()],pages,total:matching.length,grouped:true,group};
}
export function layoutGraph(nodes,links) {
  const adjacency=new Map(nodes.map(n=>[n.id,[]]));for(const l of links){adjacency.get(l.source)?.push(l.target);adjacency.get(l.target)?.push(l.source);}
  const root=nodes.find(n=>n.id==='gateway')??[...nodes].sort((a,b)=>adjacency.get(b.id).length-adjacency.get(a.id).length||a.id.localeCompare(b.id))[0];
  const levels=new Map();if(root){levels.set(root.id,0);const queue=[root.id];for(let i=0;i<queue.length;i++)for(const id of adjacency.get(queue[i])??[])if(!levels.has(id)){levels.set(id,Math.min(3,levels.get(queue[i])+1));queue.push(id);}}
  const rows=new Map();for(const n of nodes){const depth=n.external?(n.id==='attack-origin'?-1:4):levels.get(n.id)??2;if(!rows.has(depth))rows.set(depth,[]);rows.get(depth).push(n);}
  const output=[];let y=80;
  for(const [,row] of [...rows].sort(([a],[b])=>a-b)) {row.sort((a,b)=>a.type.localeCompare(b.type)||a.id.localeCompare(b.id));const columns=Math.min(4,row.length);for(let i=0;i<row.length;i++)output.push({...row[i],x:550+(i%columns-(columns-1)/2)*245,y:y+Math.floor(i/columns)*170});y+=Math.ceil(row.length/columns)*170+40;}
  return output;
}
// Prevent projected device labels from colliding after rotating the shared layout.
export function separateProjected(points) {
  const placed=[];
  for(const p of [...points].sort((a,b)=>a.y-b.y||a.id.localeCompare(b.id))) {
    let candidate={...p},found=false;
    for(let row=0;row<points.length&&!found;row++)for(const offset of [0,-150,150,-300,300,-450,450]) {
      const next={...p,x:p.x+offset,y:p.y+row*126};
      if(!placed.some(q=>Math.abs(q.x-next.x)<138&&Math.abs(q.y-next.y)<126)){candidate=next;found=true;break;}
    }
    placed.push(candidate);
  }
  return placed;
}

export function boundsOf(points,spatial) {
  if(!points.length)return {x:-90,y:-50,width:1100,height:700};
  const paddingX=spatial?100:115,paddingY=110;const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const width=Math.max(700,Math.max(...xs)-Math.min(...xs)+paddingX*2),height=Math.max(500,Math.max(...ys)-Math.min(...ys)+paddingY*2);
  return {x:(Math.min(...xs)+Math.max(...xs)-width)/2,y:(Math.min(...ys)+Math.max(...ys)-height)/2,width,height};
}
