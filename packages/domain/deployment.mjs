const templates=[
 {id:'ssh',name:'SSH 蜜点',subtitle:'终端交互 · 捕获命令',port:2222,image:'demo/cowrie:2.6',icon:'terminal'},
 {id:'web',name:'Web 蜜点',subtitle:'应用入口 · 记录请求',port:8081,image:'demo/web-decoy:1.0',icon:'globe'},
 {id:'database',name:'数据库蜜点',subtitle:'数据诱捕 · 连接审计',port:3307,image:'demo/mysql-decoy:1.0',icon:'database'},
 {id:'file',name:'文件诱饵',subtitle:'文件服务 · 访问感知',port:1445,image:'demo/file-decoy:1.0',icon:'file'},
 {id:'credential',name:'凭证诱饵',subtitle:'令牌回调 · 使用感知',port:9443,image:'demo/token-decoy:1.0',icon:'key'},
 {id:'custom',name:'自定义蜜点',subtitle:'自定义镜像与端口',port:9000,image:'',icon:'hexagon'}
];
const deployable=n=>!!n&&n.managed&&['pc','server'].includes(n.type);
export function createDraft(n,templateId,instances,{id,createdAt}){
 if(!deployable(n))throw Error('目标不可部署：需要已纳管的服务器或终端。');
 const template=templates.find(t=>t.id===templateId);
 if(!template)throw Error('请选择有效的蜜点模板。');
 const occupied=new Set([...n.ports,...instances.filter(i=>i.host===n.id&&i.status!=='failed').map(i=>i.port)]);
 let port=template.port;
 while(port<=65535&&occupied.has(port))port++;
 if(port>65535)throw Error('没有可用的建议端口，请调整端口规划。');
 return {id,host:n.id,template:templateId,ip:n.ip,port,image:template.image,level:'低交互',status:'draft',createdAt};
}
function validateDraft(d,n,instances){
 if(!deployable(n))return '目标不可部署：需要已纳管的服务器或终端。';
 if(d.host!==n.id)return '部署草稿与目标主机不匹配。';
 if(!templates.some(t=>t.id===d.template))return '请选择有效的蜜点模板。';
 if(d.ip!==n.ip)return '监听 IP 必须属于当前目标主机；多网卡地址需由真实 Agent 提供。';
 if(!Number.isInteger(d.port)||d.port<1||d.port>65535)return '端口必须为 1～65535 的整数。';
 if(n.ports.includes(d.port))return '该端口已被业务服务占用。';
 if(instances.some(x=>x.id!==d.id&&x.host===d.host&&x.port===d.port&&x.status!=='failed'))return '该端口已有蜜点实例或任务。';
 if(!d.image||d.image.length>180||! /^[a-zA-Z0-9][a-zA-Z0-9._/:@-]*$/.test(d.image))return '请填写有效的镜像引用（仅作配置预览，不拉取镜像）。';
 if(!['低交互','中交互','高交互'].includes(d.level))return '请选择交互等级。';
 return null;
}
function recommendations(nodes,edges,instances){
 const used=new Set();return nodes.filter(deployable).sort((a,b)=>(Number(b.risk)*10+edges.filter(e=>e.source===b.id||e.target===b.id).length)-(Number(a.risk)*10+edges.filter(e=>e.source===a.id||e.target===a.id).length)).filter(n=>{if(used.has(n.subnet)||instances.some(x=>x.host===n.id&&x.status!=='failed'))return false;used.add(n.subnet);return true}).slice(0,3).map(n=>({id:n.id,reason:n.risk?'覆盖风险资产，同时补充所在分区的诱捕可见性。':'覆盖尚未布点的网段，补充横向访问观测。'}));
}
export default {templates,deployable,validateDraft,recommendations};
