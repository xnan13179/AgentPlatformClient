import type { MissionNode } from '../../../../../../contracts/src/mission/graph';

const methods: Record<string, string> = {
    neighbor_inventory: '邻居缓存', neighbor_refresh: '邻居复核', arp_probe: 'ARP 地址解析',
    nmap_discovery: 'Nmap 多端口', nmap_services: 'Nmap 服务识别', icmp_echo: 'ICMP Echo',
    udp_discovery: 'UDP 设备协议', tcp_connect: 'TCP 响应', naabu_discovery: 'Naabu', zmap_discovery: 'ZMap',
    local_discovery: '同网段广播/多播', dns_cache: 'DNS 缓存线索', dns_ptr: 'DNS 反向名称', nmap_host_probes: 'Nmap 多报文发现',
};

export default function DiscoveryEvidence({ node }: { node: MissionNode }) {
    if (!node.discoveryMethods?.length && !node.hostnames?.length && !node.vendor) return null;
    return <dl className="node-discovery-evidence">
        {node.observationState && <><dt>验证状态</dt><dd>{node.observationState === 'responded' ? '已收到实际回复' : '资源线索 · 当前在线待确认'}</dd></>}
        {!!node.discoveryMethods?.length && <><dt>发现方式</dt><dd>{node.discoveryMethods.map(method => methods[method] || method).join('、')}</dd></>}
        {!!node.hostnames?.length && <><dt>主机/服务名</dt><dd>{node.hostnames.join('、')}</dd></>}
        {node.vendor && <><dt>厂商线索</dt><dd>{node.vendor}</dd></>}
    </dl>;
}
