import core from '../../domain/network.mjs';
import domain from '../../domain/deployment.mjs';
import type {AttackEvent,Snapshot,Geometry,Asset,Edge,Template,Deployment} from './types';
export const templates=domain.templates as Template[];
export const deployable=(n:Asset|undefined)=>domain.deployable(n);
export const validateDraft=(d:Deployment,n:Asset|undefined,all:Deployment[]):string|null=>domain.validateDraft(d,n,all);
export const recommend=(nodes:Asset[],edges:Edge[],all:Deployment[]):{id:string;reason:string}[]=>domain.recommendations(nodes,edges,all);
export const infer=(raw:unknown):Snapshot=>core.infer(raw);
export const layout=(nodes:Asset[],edges:Edge[],mode:string):Geometry=>{
 if(mode!=='subnet')return core.layout(nodes,edges,mode) as Geometry;
 const groups=new Map<string,Asset[]>();
 [...nodes].sort((a,b)=>a.subnet.localeCompare(b.subnet)||a.id.localeCompare(b.id)).forEach(n=>groups.set(n.subnet,[...(groups.get(n.subnet)||[]),n]));
 const positions:Geometry['positions']={},zones:Geometry['zones']=[];
 const columns=Math.min(2,groups.size);let y=55;const entries=[...groups];
 for(let row=0;row<Math.ceil(entries.length/columns);row++){
  const slice=entries.slice(row*columns,row*columns+columns),height=Math.max(...slice.map(([,ns])=>Math.ceil(ns.length/3)*112+88));
  slice.forEach(([label,ns],col)=>{const x=25+col*475;zones.push({x,y,width:450,height,label});ns.forEach((n,i)=>positions[n.id]={x:x+78+(i%3)*140,y:y+84+Math.floor(i/3)*112});});y+=height+24;
 }
 return {positions,zones,width:columns*475+25,height:y+25};
};
export const sample={version:1,demo:true,label:'HoneyAgent 实验室',collectedAt:'2026-09-21T10:30:00+08:00',assets:[
 {id:'core',name:'核心网关',ip:'10.10.0.1',subnet:'10.10.0.0/24',type:'router'},
 {id:'sw-office',name:'办公交换机',ip:'10.10.10.1',subnet:'10.10.10.0/24',type:'switch'},
 {id:'dev',name:'研发工作站',ip:'10.10.10.21',subnet:'10.10.10.0/24',mac:'00:11:22:33:44:21',type:'pc',managed:true,ports:[22],os:'Ubuntu 22.04'},
 {id:'ops',name:'运维终端',ip:'10.10.10.22',subnet:'10.10.10.0/24',mac:'00:11:22:33:44:22',type:'pc',managed:true,ports:[22],os:'Ubuntu 22.04'},
 {id:'office',name:'办公终端',ip:'10.10.10.23',subnet:'10.10.10.0/24',mac:'00:11:22:33:44:23',type:'pc',ports:[3389],os:'Windows 11'},
 {id:'sw-server',name:'服务交换机',ip:'10.10.20.1',subnet:'10.10.20.0/24',type:'switch'},
 {id:'db',name:'业务数据库',ip:'10.10.20.81',subnet:'10.10.20.0/24',mac:'00:11:22:33:55:81',type:'server',managed:true,risk:true,ports:[3306],os:'Rocky Linux'},
 {id:'backup',name:'备份服务器',ip:'10.10.20.83',subnet:'10.10.20.0/24',mac:'00:11:22:33:55:83',type:'server',managed:true,ports:[22],os:'Debian 12'},
 {id:'sw-dmz',name:'边界交换机',ip:'10.10.30.1',subnet:'10.10.30.0/24',type:'switch'},
 {id:'web',name:'Web 业务入口',ip:'10.10.30.80',subnet:'10.10.30.0/24',mac:'00:11:22:33:66:80',type:'server',managed:true,risk:true,ports:[80,443],os:'Ubuntu 22.04'},
 {id:'api',name:'API 服务',ip:'10.10.30.82',subnet:'10.10.30.0/24',mac:'00:11:22:33:66:82',type:'server',managed:true,ports:[443],os:'Debian 12'},
 {id:'unknown',name:'未纳管设备',ip:'10.10.30.9',subnet:'10.10.30.0/24',type:'iot',ports:[]}
],neighbors:[{local:'core',remote:'sw-office',localPort:'eth1',remotePort:'uplink',protocol:'LLDP'},{local:'core',remote:'sw-server',localPort:'eth2',remotePort:'uplink',protocol:'LLDP'},{local:'core',remote:'sw-dmz',localPort:'eth3',remotePort:'uplink',protocol:'LLDP'}],fdb:[{switch:'sw-office',port:'Gi1/1',mac:'00:11:22:33:44:21'},{switch:'sw-office',port:'Gi1/2',mac:'00:11:22:33:44:22'},{switch:'sw-office',port:'Gi1/3',mac:'00:11:22:33:44:23'},{switch:'sw-server',port:'Gi1/1',mac:'00:11:22:33:55:81'},{switch:'sw-server',port:'Gi1/2',mac:'00:11:22:33:55:83'},{switch:'sw-dmz',port:'Gi1/1',mac:'00:11:22:33:66:80'},{switch:'sw-dmz',port:'Gi1/2',mac:'00:11:22:33:66:82'}],flows:[{source:'web',target:'db',protocol:'TCP',port:3306},{source:'ops',target:'api',protocol:'TCP',port:443}],arp:[]};
export const initial=infer(sample);
export function zoneName(subnet:string,demo:boolean){return demo?({'10.10.0.0/24':'核心区','10.10.10.0/24':'办公区','10.10.20.0/24':'服务器区','10.10.30.0/24':'DMZ'}[subnet]||subnet):subnet;}
export const events:AttackEvent[]=[
 {id:'scan',time:'10:21:04',title:'入口侦察',subtitle:'22 / 80 / 443 端口扫描',status:'confirmed',technique:'T1046 · 网络服务发现',source:'203.0.113.42',target:'10.10.30.80',protocol:'TCP',account:'—',evidence:[{id:'FLOW-001',kind:'流量记录',summary:'同一来源在 8 秒内访问三个服务端口。',raw:'10:21:04 src=203.0.113.42 dst=10.10.30.80 dports=[22,80,443] flags=SYN count=36'}],supports:['多端口探测在短时间内集中出现。'],against:['可能是授权扫描器；尚无扫描白名单。'],conclusion:'确认观测到端口探测；恶意意图仍需核查。'},
 {id:'web',time:'10:23:17',title:'异常 Web 请求',subtitle:'入口参数触发检测规则',status:'confirmed',technique:'T1190 · 利用面向公众应用（待核实）',source:'203.0.113.42',target:'10.10.30.80',protocol:'HTTPS',account:'匿名',evidence:[{id:'WEB-014',kind:'Web 请求',summary:'请求命中应用参数异常规则，返回 500。',raw:'10:23:17 request_id=req-demo-14 remote=203.0.113.42 path=/api/report status=500 rule=INPUT_ANOMALY'}],supports:['来源与侦察事件相同，时间相邻。'],against:['HTTP 500 和规则命中不能证明漏洞利用成功。'],conclusion:'异常请求已记录，尚未确认成功利用。'},
 {id:'credential',time:'10:24:02',title:'凭证滥用？',subtitle:'应用账号异常登录',status:'inferred',technique:'T1078 · 有效账户',source:'10.10.30.80',target:'app-service',protocol:'AUTH',account:'svc_report',evidence:[{id:'AUTH-031',kind:'登录行为',summary:'业务账号从新的会话登录成功。',raw:'10:24:02 user=svc_report result=success source=10.10.30.80 session=demo-s31 mfa=not_recorded'}],supports:['异常请求后出现新会话登录。'],against:['缺少凭证读取、窃取日志。','可能由正常任务触发，时间邻近不是因果证明。'],conclusion:'登录成功是事实；凭证被窃取仅为待验证假设。'},
 {id:'lateral',time:'10:26:31',title:'异常数据库访问',subtitle:'跨区访问 · 业务边界',status:'inferred',technique:'横向访问（具体技术待核实）',source:'10.10.30.80',target:'10.10.20.81',protocol:'MySQL',account:'svc_report',evidence:[{id:'DB-052',kind:'数据库审计',summary:'账号在非基线时段发起数据库连接。',raw:'10:26:31 user=svc_report client=10.10.30.80 server=10.10.20.81:3306 result=connected baseline=outside_window'}],supports:['账号与上一事件一致，来源为同一业务主机。'],against:['没有恶意 SQL 或数据导出证据。'],conclusion:'需要复核业务计划任务，暂不能确认横向入侵。'},
 {id:'honeypot',time:'10:29:44',title:'SSH 蜜点命中',subtitle:'诱捕会话 · 命令留痕',status:'honeypot',technique:'T1059.004 · Unix Shell',source:'10.10.30.80',target:'10.10.20.83:2222',protocol:'SSH',account:'root（诱饵账号）',evidence:[{id:'HONEY-087',kind:'蜜点会话',summary:'诱饵服务记录登录和环境探测命令。',raw:'10:29:44 session=demo-h87 src=10.10.30.80 dst=10.10.20.83:2222 user=root\ncommands=["whoami","uname -a","pwd"]\nartifact_download=none'}],supports:['存在蜜点会话记录与命令序列。','来源与异常业务访问关联。'],against:['常见命令不能用于识别某个组织。','源主机可能被代理使用。'],conclusion:'样例中确认命中蜜点；攻击者身份与组织无法确定。'},
 {id:'exfil',time:'10:31:00',title:'数据外传？',subtitle:'待调查 · 尚缺证据',status:'missing',technique:'未确认',source:'未知',target:'未知',protocol:'未知',account:'未知',evidence:[],supports:[],against:['没有外联流量、文件传输或 DLP 记录。'],conclusion:'调查占位节点，不代表已发生外传。'}
];
export const attackLinks=[{from:'scan',to:'web',proof:false,label:'同源 / 时间邻近'},{from:'web',to:'credential',proof:false,label:'待验证因果'},{from:'credential',to:'lateral',proof:false,label:'同账号 / 待验证'},{from:'lateral',to:'honeypot',proof:false,label:'同源 / 待验证'},{from:'honeypot',to:'exfil',proof:false,label:'证据缺口'}];


