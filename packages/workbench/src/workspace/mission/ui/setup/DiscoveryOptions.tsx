export const DISCOVERY_TCP_PORTS = '21,22,23,25,53,80,110,135,139,143,389,443,445,515,554,587,631,993,1433,1521,2049,2375,3306,3389,5357,5432,5900,5985,8000,8080,8443,9100';

export default function DiscoveryOptions({ udp, reverseDns, onUdp, onDns, onPreset }: {
    udp: boolean; reverseDns: boolean; onUdp: (enabled: boolean) => void; onDns: (enabled: boolean) => void; onPreset: (ports: string) => void;
}) {
    return <div className="setup-discovery-options">
        <div className="setup-port-presets"><span>TCP 端口预设</span><button type="button" onClick={() => onPreset(DISCOVERY_TCP_PORTS)}>常见资源 · 32 端口</button><button type="button" onClick={() => onPreset('22,80,443,445,3389')}>快速 · 5 端口</button></div>
        <label className="setup-check"><input type="checkbox" aria-label="UDP设备发现" checked={udp} onChange={event => onUdp(event.target.checked)}/>同时查询 UDP 设备发现协议</label>
        <small>NBNS、SSDP、WS-Discovery、mDNS；包含同网段广播/多播，用于发现 Windows、打印机和其他设备。</small>
        <label className="setup-check"><input type="checkbox" aria-label="DNS资源线索" checked={reverseDns} onChange={event => onDns(event.target.checked)}/>补充 DNS 缓存与反向名称线索</label>
        <small>使用 Agent 系统配置的解析器；名称记录标为待确认，不视为在线证明。</small>
        <p>ARP 解析直连设备，Nmap 扫描所有目标，TCP 与设备协议补充发现。无需先响应 Ping，工具执行情况会逐项记录。</p>
    </div>;
}
