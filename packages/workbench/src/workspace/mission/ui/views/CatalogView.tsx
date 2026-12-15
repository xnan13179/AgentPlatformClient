import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Fingerprint, Globe, KeyRound, Layers, PlugZap, RefreshCw, Search, Shield, Wrench } from 'lucide-react';
import { localAgent } from '../../../../platform/agent/local-agent';
import type { AgentPluginInfo, AgentRiskModelInfo, AgentToolInfo, LocalAgentStatus } from '../../../../../../contracts/src/local-agent';
import { groupTools, TOOL_DESCRIPTIONS } from '../shared/toolCatalog';

type CatalogTab = 'tools' | 'plugins' | 'rules' | 'protocols' | 'subdomains' | 'fingerprints';

const PROTOCOL_DETAILS: readonly { id: string; port: string; check: string }[] = [
    { id: 'Redis', port: '6379', check: 'INFO server 无凭据访问控制核查' },
    { id: 'Memcached', port: '11211', check: 'stats 统计未认证访问核查' },
    { id: 'MongoDB', port: '27017', check: 'listDatabases 匿名元数据核查' },
    { id: 'ZooKeeper', port: '2181', check: '四字命令 ruok 未授权核查' },
    { id: 'FTP', port: '21', check: '匿名登录与 AUTH TLS 协商' },
    { id: 'Telnet', port: '23', check: '明文远程管理通道暴露' },
    { id: 'VNC', port: '5900', check: 'Security Type None 无认证检测' },
    { id: 'SSH', port: '22', check: '旧版 SSHv1 与弱算法姿态' },
    { id: 'SMB', port: '445', check: 'SMB2 协议版本与强制签名位' },
    { id: 'RDP', port: '3389', check: '非 NLA 旧式安全协商检测' },
    { id: 'WinRM', port: '5985', check: 'Basic 明文认证与 HTTP 暴露' },
    { id: 'MySQL', port: '3306', check: '握手版本与 TLS 能力位' },
    { id: 'PostgreSQL', port: '5432', check: 'SSLRequest TLS 协商支持' },
    { id: 'MSSQL', port: '1433', check: 'TDS Pre-Login 加密策略位' },
    { id: 'Oracle TNS', port: '1521', check: 'TNS Listener 可达性与版本' },
    { id: 'SNMP', port: 'UDP 161', check: 'SNMPv2c 默认 public 团体字' },
];

const FREE_INTEL_SOURCES = [
    'crt.sh', 'AlienVault OTX', 'HackerTarget', 'RapidDNS', 'Anubis', 'ThreatMiner',
    'Wayback Machine', 'Sublist3r', 'ThreatCrowd', 'SiteDossier', 'SonarSearch',
    'CommonCrawl', 'Archive.is', 'Riddler',
];

const KEY_INTEL_SOURCES = [
    { name: 'FOFA', env: 'TRACEGRID_FOFA_EMAIL / TRACEGRID_FOFA_KEY' },
    { name: 'Hunter', env: 'TRACEGRID_HUNTER_KEY' },
    { name: 'Shodan', env: 'TRACEGRID_SHODAN_KEY' },
    { name: 'ZoomEye', env: 'TRACEGRID_ZOOMEYE_KEY' },
    { name: 'VirusTotal', env: 'TRACEGRID_VT_KEY' },
    { name: 'ThreatBook', env: 'TRACEGRID_THREATBOOK_KEY' },
    { name: 'FullHunt', env: 'TRACEGRID_FULLHUNT_KEY' },
    { name: 'PassiveTotal', env: 'TRACEGRID_PT_USER / TRACEGRID_PT_KEY' },
];

const FINGERPRINT_GROUPS = [
    { title: 'Web 服务器与网关 (25+)', items: 'Nginx, Tengine, OpenResty, Apache, IIS, Caddy, Traefik, Envoy, HAProxy, Kong, APISIX, Varnish, Cloudflare' },
    { title: '后端框架与中间件 (28+)', items: 'Spring Boot, Swagger, Knife4j, Druid, Tomcat, Shiro, Struts, WebLogic, WebSphere, JBoss, Jetty, PHP, ThinkPHP, Laravel, Django, Flask, FastAPI, Express, Next.js, ASP.NET' },
    { title: 'DevOps / 云原生 / 观测 (42+)', items: 'Grafana, Jenkins, GitLab, Gitea, Jira, Confluence, Nacos, Apollo, Eureka, Sentinel, XXL-JOB, Airflow, Kibana, Elasticsearch, SkyWalking, Prometheus, Zabbix, JumpServer, Harbor, MinIO, RabbitMQ, ActiveMQ, RocketMQ, Consul, Etcd, Vault, Portainer, Rancher, K8s, Argo CD, SonarQube, Nexus, Jupyter, phpMyAdmin' },
    { title: '企业 OA / ERP / BI / CMS (20+)', items: 'RuoYi, JeecgBoot, FineReport, FineBI, Seeyon OA, Weaver OA, Landray OA, Tongda OA, Yonyou, Kingdee, Zentao, YApi, WordPress, Drupal, Odoo, Nextcloud' },
    { title: '网络与安全设备 (18+)', items: 'Hikvision, Dahua, Ruijie, Sangfor, Huawei, H3C, Cisco, FortiGate, PAN-OS, F5 BIG-IP, Citrix NetScaler, VMware ESXi/vCenter, MikroTik, OpenWrt, Exchange' },
    { title: 'Favicon 与 TLS 证书指纹', items: 'MurmurHash3-32 / MD5 图标识别（38+ 系统指纹）+ X.509 DER Subject CN / Org 解析' },
];

export default function CatalogView({ onBack }: { onBack?: () => void }) {
    const [tab, setTab] = useState<CatalogTab>('tools');
    const [status, setStatus] = useState<LocalAgentStatus>();
    const [loading, setLoading] = useState(true);
    const [query, setQuery] = useState('');

    async function refresh() {
        setLoading(true);
        try { setStatus(await localAgent().status()); }
        finally { setLoading(false); }
    }

    useEffect(() => { void refresh(); }, []);

    const agent = status?.agents?.find(a => a.online) || status?.agents?.[0];
    const networkTools: AgentToolInfo[] = agent?.networkTools || status?.networkTools || [];
    const hostTools: AgentToolInfo[] = agent?.hostTools || status?.hostTools || [];
    const allToolGroups = useMemo(() => {
        const net = groupTools(networkTools, false, false);
        const host = hostTools.length ? [['主机体检', hostTools] as [string, AgentToolInfo[]]] : [];
        return [...net, ...host];
    }, [networkTools, hostTools]);

    const exposureRules = useMemo(() => networkTools.find(t => t.id === 'app_exposure_audit')?.templates || [], [networkTools]);
    const exposureTool = networkTools.find(t => t.id === 'app_exposure_audit');
    const plugins = useMemo(() => (exposureTool?.plugins || []) as AgentPluginInfo[], [exposureTool]);
    const pluginErrors = useMemo(() => exposureTool?.pluginErrors || [], [exposureTool]);
    const riskModels = useMemo(() => (exposureTool?.riskModels || []) as AgentRiskModelInfo[], [exposureTool]);
    const needle = query.trim().toLowerCase();

    return <div className="catalog-shell">
        <header className="mission-topbar">
            <div className="topbar-left">
                {onBack && <button type="button" className="topbar-btn" onClick={onBack}><ArrowLeft size={13}/>返回</button>}
                <strong className="topbar-title">能力与规则库</strong>
            </div>
            <div className="topbar-actions">
                <button type="button" className="topbar-btn" disabled={loading} onClick={() => { void refresh(); }}>
                    <RefreshCw size={13}/>{loading ? '同步中…' : '刷新'}
                </button>
            </div>
        </header>

        <div className="view-scroll">
            <div className="view-container">
                <section className="view-card">
                    <div className="view-toolbar">
                        <div className="seg-group" role="tablist" aria-label="知识库分类">
                            <button type="button" role="tab" aria-selected={tab === 'tools'} onClick={() => setTab('tools')}><Wrench size={12}/>原子能力 ({networkTools.length + hostTools.length})</button>
                            <button type="button" role="tab" aria-selected={tab === 'plugins'} onClick={() => setTab('plugins')}><PlugZap size={12}/>插件 ({plugins.length})</button>
                            <button type="button" role="tab" aria-selected={tab === 'rules'} onClick={() => setTab('rules')}><Shield size={12}/>暴露规则 ({exposureRules.length || '34+'})</button>
                            <button type="button" role="tab" aria-selected={tab === 'protocols'} onClick={() => setTab('protocols')}><KeyRound size={12}/>认证协议 (16)</button>
                            <button type="button" role="tab" aria-selected={tab === 'subdomains'} onClick={() => setTab('subdomains')}><Globe size={12}/>情报源 (22)</button>
                            <button type="button" role="tab" aria-selected={tab === 'fingerprints'} onClick={() => setTab('fingerprints')}><Fingerprint size={12}/>指纹库 (130+)</button>
                        </div>
                        <div className="view-search">
                            <Search size={13}/>
                            <input type="search" aria-label="搜索规则与能力" value={query} onChange={e => setQuery(e.target.value)} placeholder="搜索名称或关键词…"/>
                        </div>
                    </div>

                    {tab === 'tools' && <div className="catalog-groups">
                        {allToolGroups.length === 0 ? <div className="view-empty compact"><Layers size={22}/><p>未连接到采集端</p></div> : allToolGroups.map(([mod, items]) => {
                            const visible = needle ? items.filter(t => `${t.name} ${t.id} ${TOOL_DESCRIPTIONS[t.id] || t.purpose || ''}`.toLowerCase().includes(needle)) : items;
                            if (!visible.length) return null;
                            return <div key={mod} className="catalog-group">
                                <div className="catalog-group-head"><strong>{mod}</strong><span>{visible.filter(i => i.available).length}/{visible.length}</span></div>
                                <div className="catalog-grid">
                                    {visible.map(t => (
                                        <article key={t.id} className={'catalog-item' + (!t.available ? ' disabled' : '')} title={t.id}>
                                            <div className="catalog-item-head">
                                                <strong>{t.name}</strong>
                                                <span className={'status-pill-xs ' + (t.available ? 'ok' : 'off')}>{t.available ? '就绪' : '未就绪'}</span>
                                            </div>
                                            <p>{TOOL_DESCRIPTIONS[t.id] || t.purpose || t.reason || ''}</p>
                                        </article>
                                    ))}
                                </div>
                            </div>;
                        })}
                    </div>}

                    {tab === 'plugins' && <div className="catalog-plugins">
                        <div className="rule-banner">插件目录：<code>AgentPlatformAgent/config/plugins/</code>（YAML 声明式只读规则与风险模型，采集端每次任务重新加载）</div>
                        {pluginErrors.length > 0 && <div className="view-empty compact">
                            <Shield size={18}/><p>存在 {pluginErrors.length} 个校验失败的插件包（已整包跳过）：
                            {pluginErrors.map(item => `${item.source}：${item.error}`).join('；')}</p>
                        </div>}
                        {!plugins.length && !pluginErrors.length ? <div className="view-empty compact">
                            <PlugZap size={22}/><p>未安装插件。把 plugin.yaml 放入 config/plugins/ 后点「刷新」即可生效。</p>
                        </div> : <div className="catalog-grid">
                            {plugins.filter(p => !needle || `${p.id} ${p.name} ${p.source}`.toLowerCase().includes(needle)).map(p => (
                                <article key={p.id} className={'catalog-item' + (p.enabled ? '' : ' disabled')} title={p.sha256}>
                                    <div className="catalog-item-head">
                                        <strong>{p.name}</strong>
                                        <span className={'status-pill-xs ' + (p.enabled ? 'ok' : 'off')}>{p.enabled ? '已启用' : '已停用'}</span>
                                    </div>
                                    <p>{p.enabled ? `${p.rules} 条规则` : '已停用，规则不参与检测'}{p.riskProfile ? ' · 含风险模型' : ''}</p>
                                    <small className="meta-chip">{p.id} · v{p.version} · {p.source}</small>
                                </article>
                            ))}
                            {riskModels.map(r => (
                                <article key={r.id} className="catalog-item" title={r.pluginId}>
                                    <div className="catalog-item-head">
                                        <strong>风险模型 · {r.name}</strong>
                                        <span className="status-pill-xs ok">生效中</span>
                                    </div>
                                    <p>{r.overrides} 条严重度覆盖规则，来自插件 {r.pluginId}；原始证据不受影响。</p>
                                    <small className="meta-chip">{r.id} · v{r.version}</small>
                                </article>
                            ))}
                        </div>}
                    </div>}

                    {tab === 'rules' && <div className="catalog-rules">
                        <div className="rule-banner">自定义规则目录：<code>AgentPlatformAgent/config/rules/*.json</code>（仅只读 GET/HEAD）</div>
                        <div className="data-table-wrap">
                            <table className="data-table">
                                <thead><tr><th>规则 ID</th><th>组件</th><th>检测项</th><th>类别</th><th>级别</th></tr></thead>
                                <tbody>
                                    {exposureRules.filter(r => !needle || `${r.id} ${r.app || ''} ${r.title}`.toLowerCase().includes(needle)).map(rule => (
                                        <tr key={rule.id}>
                                            <td><code className="mono-pill">{rule.id}</code></td>
                                            <td><strong>{rule.app || 'Web'}</strong></td>
                                            <td>{rule.title}</td>
                                            <td><span className="meta-chip">{rule.category || '配置暴露'}</span></td>
                                            <td><span className={'sev-tag ' + rule.severity}>{rule.severity.toUpperCase()}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>}

                    {tab === 'protocols' && <div className="catalog-grid">
                        {PROTOCOL_DETAILS.filter(p => !needle || `${p.id} ${p.port} ${p.check}`.toLowerCase().includes(needle)).map(p => (
                            <article key={p.id} className="catalog-item">
                                <div className="catalog-item-head"><strong>{p.id}</strong><code>{p.port}</code></div>
                                <p>{p.check}</p>
                            </article>
                        ))}
                    </div>}

                    {tab === 'subdomains' && <div className="intel-layout">
                        <div className="intel-block">
                            <h3>免密钥公开源 (14)</h3>
                            <div className="intel-chips">{FREE_INTEL_SOURCES.filter(s => !needle || s.toLowerCase().includes(needle)).map(s => <span key={s} className="intel-chip free">{s}</span>)}</div>
                        </div>
                        <div className="intel-block">
                            <h3>可选 API 源 (8)</h3>
                            <div className="catalog-grid">
                                {KEY_INTEL_SOURCES.filter(s => !needle || `${s.name} ${s.env}`.toLowerCase().includes(needle)).map(s => (
                                    <article key={s.name} className="catalog-item">
                                        <div className="catalog-item-head"><strong>{s.name}</strong></div>
                                        <p><code>{s.env}</code></p>
                                    </article>
                                ))}
                            </div>
                        </div>
                    </div>}

                    {tab === 'fingerprints' && <div className="catalog-grid wide">
                        {FINGERPRINT_GROUPS.filter(g => !needle || `${g.title} ${g.items}`.toLowerCase().includes(needle)).map(g => (
                            <article key={g.title} className="catalog-item">
                                <div className="catalog-item-head"><strong>{g.title}</strong></div>
                                <p>{g.items}</p>
                            </article>
                        ))}
                    </div>}
                </section>
            </div>
        </div>
    </div>;
}
