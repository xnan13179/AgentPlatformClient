import type { AgentToolInfo } from '../../../../../../contracts/src/local-agent';

export const MODULE_ORDER = ['资源发现', '服务识别', '服务体检', '风险分析', '主机体检'] as const;

export const TOOL_DESCRIPTIONS: Record<string, string> = {
    fast_port_discovery: '并发主机与多端口存活探测，快速摸清开放端口',
    passive_subdomain_discovery: '22 路情报源（14 路公开 + 8 路可选空间测绘 API）并行被动子域名枚举',
    domain_intel: '被动采集域名 DNS 记录，识别 12+ 主流 CDN/WAF 并审计 SPF/DMARC 邮件防伪策略',
    service_fingerprint: '内置 130+ 企业组件/中间件/设备签名、Favicon MMH3/MD5 与 TLS 证书深度指纹识别',
    js_audit: '深度同源 JS 爬取、29 类敏感特征脱敏扫描、SourceMap 暴露、内网线索与 API 路径提取',
    service_auth_audit: '16 类协议深度只读认证与加密姿态审计（含 SMB 签名、MSSQL/RDP/SNMP/SSH 等）',
    app_exposure_audit: '34+ 内置及自定义只读管理控制台与 API 文档暴露核查（支持 config/rules/*.json）',
    dir_audit: '只读探测 54 条精选 Web 敏感目录、管理入口、API 文档、调试端点与备份文件（双基线 Soft-404 抑制）',
    web_posture_audit: '同源链接与表单爬取、输出编码复核、详细错误回显、OPTIONS 高风险方法与安全头检查',
    web_audit: 'Web 响应头、Cookie 属性、CORS、目录索引与 .git/.env 检查',
    service_audit: 'Redis/Memcached/MongoDB/ES/Docker 无凭据元数据访问控制核查',
    tls_certificate: 'TLS 协议版本、证书有效期与信任链校验',
    http_headers: 'HTTP 基础响应头与浏览器防护策略检查',
    ssh_banner: 'SSH 协议版本与服务端 Banner 识别',
    device_identity: 'HTTP/IPP 设备属性、标题与打印机/网络设备画像',
    nmap_discovery: 'Nmap 多端口存活发现（不依赖 Ping）',
    nmap_services: 'Nmap 服务与产品版本深度识别',
    nmap_smb_identity: 'SMB 操作系统与计算机名身份识别',
    nmap_smb_audit: 'SMB 协议版本与消息签名配置检查',
    nmap_ssh_audit: 'SSH 密钥交换/加密算法与主机公钥审计',
    nmap_tls_audit: 'TLS/SSL 弱协议与密码套件枚举',
    nmap_database_audit: 'MySQL / Redis 协议信息暴露检查',
    nmap_rdp_audit: 'RDP 加密与 NLA 身份验证协商检查',
    nmap_smb_vuln: 'SMB MS17-010 漏洞特征专项检测',
    nuclei_checks: 'Nuclei 项目内置只读资产问题模板核查',
    nuclei_baseline: 'Nuclei HTTP 基础配置规则核查',
    naabu_discovery: 'Naabu 高速 TCP Connect 端口发现',
    tcp_connect: '标准 TCP 端口可达性观测',
    icmp_echo: 'ICMP Echo 存活探测',
    arp_probe: '直连内网 ARP 地址解析',
    udp_discovery: 'UDP 设备发现（NBNS/mDNS/SSDP/WSD）',
    local_discovery: '同网段广播与多播设备发现',
    neighbor_inventory: '读取系统 ARP/邻居缓存资源清单',
    neighbor_refresh: '探测后复核更新邻居缓存线索',
    dns_cache: '读取系统 DNS 缓存线索',
    dns_ptr: 'DNS 反向 PTR 名称查询',
    response_verify: '对未响应候选线索执行多协议补充复核',
    exposure_review: '汇总全量证据生成资产暴露面与风险报告',
};

export const QUICK_BUNDLES = {
    network: [
        { label: '全面推荐', tools: ['fast_port_discovery', 'service_fingerprint', 'web_audit', 'js_audit', 'app_exposure_audit', 'dir_audit', 'web_posture_audit', 'service_auth_audit', 'exposure_review'] },
        { label: '快速发现+指纹', tools: ['fast_port_discovery', 'arp_probe', 'service_fingerprint', 'device_identity'] },
        { label: 'Web 与目录/JS', tools: ['fast_port_discovery', 'service_fingerprint', 'web_audit', 'js_audit', 'app_exposure_audit', 'dir_audit', 'web_posture_audit', 'tls_certificate'] },
        { label: '认证与中间件', tools: ['fast_port_discovery', 'service_fingerprint', 'service_auth_audit', 'service_audit', 'nmap_smb_audit', 'nmap_ssh_audit'] },
    ],
    external: [
        { label: '域名全面体检', tools: ['passive_subdomain_discovery', 'domain_intel', 'fast_port_discovery', 'service_fingerprint', 'web_audit', 'js_audit', 'app_exposure_audit', 'dir_audit', 'web_posture_audit', 'tls_certificate', 'exposure_review'] },
        { label: 'Web 暴露+目录+JS', tools: ['service_fingerprint', 'web_audit', 'js_audit', 'app_exposure_audit', 'dir_audit', 'web_posture_audit', 'tls_certificate'] },
        { label: '端口+认证审计', tools: ['fast_port_discovery', 'service_fingerprint', 'service_auth_audit', 'service_audit'] },
    ],
} as const;

export function groupTools(tools: AgentToolInfo[], external = false, isLocal = false) {
    const filtered = tools.filter(tool => !external || tool.externalAvailable !== false);
    const groups = new Map<string, AgentToolInfo[]>();
    for (const tool of filtered) {
        const key = isLocal ? '主机体检' : (tool.module || '其他能力');
        const list = groups.get(key) || [];
        list.push(tool);
        groups.set(key, list);
    }
    return [...groups.entries()].sort((a, b) => {
        const ia = MODULE_ORDER.indexOf(a[0] as typeof MODULE_ORDER[number]);
        const ib = MODULE_ORDER.indexOf(b[0] as typeof MODULE_ORDER[number]);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
}
