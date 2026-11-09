import type { MissionNode } from '../../../../../../contracts/src/mission/graph';
import { addressRecordSource } from '../../model/graph/verification.mjs';

const methods: Record<string, string> = {
    neighbor_inventory: '邻居缓存', neighbor_refresh: '邻居复核', arp_probe: 'ARP 地址解析',
    nmap_discovery: 'Nmap 多端口', nmap_services: 'Nmap 服务识别', icmp_echo: 'ICMP Echo',
    udp_discovery: 'UDP 设备协议', tcp_connect: 'TCP 响应', naabu_discovery: 'Naabu', zmap_discovery: 'ZMap',
    local_discovery: '同网段广播/多播', dns_cache: 'DNS 缓存线索', dns_ptr: 'DNS 反向名称', nmap_host_probes: 'Nmap 多报文发现',
    device_identity: '设备属性查询',
    response_verify: '多协议补充复核',
};
const reviewStates = { responded: '已收到实际协议响应', no_response: '已复核，本次未收到响应', limited: '复核受限，未能完整检查', not_checked: '缺少补充复核记录' };

export default function DiscoveryEvidence({ node }: { node: MissionNode }) {
    if (!node.observationState && !node.verification && !node.discoveryMethods?.length && !node.hostnames?.length && !node.vendor) return null;
    return <dl className="node-discovery-evidence">
        {node.observationState && <><dt>响应状态</dt><dd>{node.observationState === 'responded' ? '已收到实际回复' : addressRecordSource(node) + '，尚未证实在线'}</dd></>}
        {(node.verification || node.observationState === 'candidate') && <><dt>补充复核</dt><dd title={node.verification?.summary}>{node.verification ? reviewStates[node.verification.state] : '尚无补充复核记录'}{node.verification?.summary && <p>{node.verification.summary}</p>}</dd></>}
        {!!node.discoveryMethods?.length && <><dt>发现方式</dt><dd>{node.discoveryMethods.map(method => methods[method] || method).join('、')}</dd></>}
        {!!node.hostnames?.length && <><dt>主机/服务名</dt><dd>{node.hostnames.join('、')}</dd></>}
        {node.identity && <><dt>设备画像</dt><dd>{node.identity.summary}</dd>
            {!!node.identity.products.length && <><dt>产品声明</dt><dd>{node.identity.products.join('、')}</dd></>}
            {!!node.identity.os && <><dt>系统声明</dt><dd>{node.identity.os}</dd></>}
            {!!node.identity.model && <><dt>设备型号</dt><dd>{node.identity.model}</dd></>}
        </>}
        {node.vendor && <><dt>厂商线索</dt><dd>{node.vendor}</dd></>}
    </dl>;
}
