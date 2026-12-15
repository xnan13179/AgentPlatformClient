import { Building2, ClipboardCheck, Cpu, Laptop, Monitor, Radar, ScanSearch, Server, Tag, Wifi } from 'lucide-react';
import type { MissionNode } from '../../../../../../contracts/src/mission/graph';
import { addressRecordSource } from '../../model/graph/verification.mjs';
import { displayHost, serviceLines } from '../../../../../../domain/mission/projection/host-label.mjs';
import type { LucideIcon } from 'lucide-react';

function Fact({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
    return <><Icon size={13} aria-hidden="true"/>{children}</>;
}

const methods: Record<string, string> = {
    neighbor_inventory: '邻居缓存', neighbor_refresh: '邻居复核', arp_probe: 'ARP 地址解析',
    nmap_discovery: 'Nmap 多端口', nmap_services: 'Nmap 服务识别', icmp_echo: 'ICMP Echo',
    udp_discovery: 'UDP 设备协议', tcp_connect: 'TCP 响应', naabu_discovery: 'Naabu', zmap_discovery: 'ZMap',
    local_discovery: '同网段广播/多播', dns_cache: 'DNS 缓存线索', dns_ptr: 'DNS 反向名称', nmap_host_probes: 'Nmap 多报文发现',
    device_identity: '设备属性查询',
    response_verify: '多协议补充复核',
    passive_subdomain_discovery: '多源被动子域名',
};
const reviewStates = { responded: '已收到实际协议响应', no_response: '已复核，本次未收到响应', limited: '复核受限，未能完整检查', not_checked: '缺少补充复核记录' };

export function ServiceList({ services }: { services: string[] }) {
    const lines = serviceLines(services);
    return lines.length ? <ul className="service-list">{lines.map(line => <li key={line.port}>
        <b>{line.port}</b>
        <span>{line.detail || '未报出服务名'}</span>
        {line.purpose && <em>{line.purpose}</em>}
    </li>)}</ul> : <span className="node-block-empty">未观测到开放服务</span>;
}

export default function DiscoveryEvidence({ node }: { node: MissionNode }) {
    if (!node.observationState && !node.verification && !node.discoveryMethods?.length && !node.hostnames?.length && !node.vendor && !node.services?.length) return null;
    const shown = displayHost(node);
    const found = (node.discoveryMethods ?? []).map(method => methods[method] || method);
    const responded = node.observationState === 'responded';
    return <div className="node-discovery-evidence">
        <dl className="evidence-facts">
            <dt><Fact icon={ScanSearch}>身份把握</Fact></dt><dd>{shown.note}</dd>
            {!!found.length && <><dt><Fact icon={Radar}>发现方式</Fact></dt><dd><ul className="method-list">{found.map(name => <li key={name}>{name}</li>)}</ul></dd></>}
            {node.observationState && <><dt><Fact icon={Wifi}>响应状态</Fact></dt><dd className={responded ? 'response-live' : undefined}>{responded ? '已收到实际回复' : addressRecordSource(node) + '，尚未证实在线'}</dd></>}
            {(node.verification || node.observationState === 'candidate') && <><dt><Fact icon={ClipboardCheck}>补充复核</Fact></dt><dd title={node.verification?.summary}>{node.verification ? reviewStates[node.verification.state] : '尚无补充复核记录'}{node.verification?.summary && <p>{node.verification.summary}</p>}</dd></>}
            {!!shown.names.length && <><dt><Fact icon={Tag}>可用名称</Fact></dt><dd>{shown.names.join('、')}</dd></>}
            {node.identity && <><dt><Fact icon={Monitor}>设备类型</Fact></dt><dd title={node.identity.basis?.join('；')}>{node.identity.category || node.identity.deviceType}</dd></>}
            {!!node.identity?.basis?.length && <><dt><Fact icon={ClipboardCheck}>分类依据</Fact></dt><dd>{node.identity.basis.join('；')}</dd></>}
            {!!node.identity?.products?.length && <><dt><Fact icon={Server}>产品声明</Fact></dt><dd>{node.identity.products.join('、')}</dd></>}
            {!!node.identity?.os && <><dt><Fact icon={Laptop}>系统声明</Fact></dt><dd>{node.identity.os}</dd></>}
            {!!node.identity?.model && <><dt><Fact icon={Cpu}>设备型号</Fact></dt><dd>{node.identity.model}</dd></>}
            {node.vendor && <><dt><Fact icon={Building2}>厂商线索</Fact></dt><dd>{node.vendor}</dd></>}
        </dl>
    </div>;
}
