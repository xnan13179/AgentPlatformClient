import {
  RANGE_SCALE,
  type DrillKind,
  type TraceEdge,
  type TraceNode,
  type TraceSubgraph,
  type TraceTimeRange,
  type TraceVerdict,
} from "./traceTypes";

export type AssetHint = {
  ip: string;
  name: string;
  subnet: string;
  type: string;
  managed: boolean;
  risk: boolean;
  ports: number[];
  os: string;
};

// 合成演示数据（IP 取 RFC 5737/3330 文档保留段，非真实观测）。
// 数据层对齐 v2 平台 GraphBuilder 的行为：按 IP 查询构建子图、
// 关联 IP 支持增量展开、团伙/工具支持下钻。阶段 3 接服务端时，
// 只需把本文件的 fetchSubgraph/expandIp/drillNode 换成 HTTP 调用。

type Owner = "A" | "B" | "C" | "shared";

const RAW_NODES: TraceNode[] = [
  // ---- L0 攻击者画像 ----
  {
    id: "group:scarlet-7",
    type: "attacker",
    label: "Scarlet-7 团伙",
    layer: "L0",
    member_count: 12,
    session_count: 348,
    browser: "Chrome 124 (Headless)",
    os: "Windows 10 / Ubuntu 22.04",
    first_seen: "2026-09-02 03:11",
    last_seen: "2026-09-27 19:44",
    summary:
      "同设备指纹聚合的爆破团伙：JS/Canvas 指纹一致，UA 与时区不匹配。",
  },
  {
    id: "family:f-2209",
    type: "family_cluster",
    label: "家族 f-2209",
    layer: "L0",
    family_label: "同算法家族",
    member_count: 7,
    family_confidence: 0.92,
    detail: "依据 SSH 爆破时间序列的周期性与字典重合度聚类。",
  },
  {
    id: "bot:bot-66",
    type: "bot_identity",
    label: "Bot-66 无头集群",
    layer: "L0",
    browser: "Chrome 124 Headless",
    os: "Ubuntu 22.04",
    session_count: 120,
    detail: "WebDAV 探测 + 表单爆破自动化行为，会话间隔呈 40s 周期。",
  },
  {
    id: "bot:bot-b",
    type: "bot_identity",
    label: "Bot-B 代理控制器",
    layer: "L0",
    browser: "Python httpx/2.7",
    os: "未知",
    session_count: 63,
    detail: "代理侧控制会话，TLS JA4 与 Hydra 出口一致。",
  },
  {
    id: "bot:scanner-nmap",
    type: "bot_identity",
    label: "Nmap 扫描器",
    layer: "L0",
    browser: "-",
    os: "Linux 5.x",
    session_count: 8,
    detail: "SYN 扫描 + 服务版本探测，无爆破行为。",
  },

  // ---- L1 受控基础设施 ----
  {
    id: "ip:198.51.100.23",
    type: "controlled_ip",
    label: "198.51.100.23",
    layer: "L1",
    geo: "新加坡",
    asn: "AS9506",
    identity: "VPS",
    risk_score: 78,
    risk_level: "high",
    is_proxy: true,
    proxy_types: ["SOCKS5"],
    family: "f-2209",
    family_confidence: 0.88,
    session_count: 41,
    first_seen: "2026-09-03 14:20",
    last_seen: "2026-09-26 02:35",
    summary: "同时承载爆破流量与代理转发，TLS 指纹与团伙主控一致。",
  },
  {
    id: "ip:198.51.100.87",
    type: "family_member",
    label: "198.51.100.87",
    layer: "L1",
    geo: "香港",
    asn: "AS135377",
    risk_score: 65,
    risk_level: "medium",
    family: "f-2209",
    family_confidence: 0.81,
    session_count: 22,
    summary: "家族成员，爆破节奏与主控同步，未见代理行为。",
  },
  {
    id: "ip:203.0.113.4",
    type: "related_ip",
    label: "203.0.113.4",
    layer: "L1",
    geo: "日本大阪",
    asn: "AS2516",
    risk_score: 58,
    risk_level: "medium",
    relation_kinds: ["ja4", "proxy_type"],
    expandable: 4,
    session_count: 12,
    summary: "候选关联 IP（+4 待展开）：JA4 指纹一致且共用出口。",
  },
  {
    id: "ip:203.0.113.9",
    type: "tool_peer",
    label: "203.0.113.9",
    layer: "L1",
    geo: "韩国首尔",
    asn: "AS4766",
    risk_score: 52,
    risk_level: "medium",
    session_count: 9,
    summary: "同工具指纹对端：SSH 客户端 banner 与 Hydra 变体一致。",
  },
  {
    id: "cred:root/admin",
    type: "credential",
    label: "root / admin",
    layer: "L1",
    attempts: 1436,
    detail: "爆破字典命中 top-500 弱口令组合，root 成功 1 次（已改密）。",
  },
  {
    id: "cred:oracle/scott",
    type: "credential",
    label: "oracle / scott",
    layer: "L1",
    attempts: 312,
    detail: "Oracle 默认账户爆破，未成功，触发账户锁定策略。",
  },
  {
    id: "ip:203.0.113.31",
    type: "related_ip",
    label: "203.0.113.31",
    layer: "L1",
    geo: "日本东京",
    asn: "AS2516",
    risk_score: 61,
    risk_level: "medium",
    relation_kinds: ["cluster", "ssh_attack"],
    expandable: 3,
    session_count: 15,
    summary: "候选关联 IP（+3 待展开）：同候选簇且爆破时段重合。",
  },

  // ---- L2 研判对象 ----
  {
    id: "ip:203.0.113.66",
    type: "focus_ip",
    label: "203.0.113.66",
    layer: "L2",
    geo: "日本东京",
    asn: "AS2516",
    identity: "Bot",
    risk_score: 86,
    risk_level: "high",
    is_proxy: false,
    session_count: 120,
    first_seen: "2026-09-05 01:47",
    last_seen: "2026-09-27 22:10",
    intent_label: "数据窃取 · 爆破",
    attack_methods: ["SSH 爆破", "蜜点踩点", "Token 触发", "Web 目录爆破"],
    summary:
      "当前研判对象：来自东京的 Bot 流量，命中蜜点两次，触发 Token 三次，与 f-2209 家族高度关联。",
  },

  // ---- L3 行为证据与工具 ----
  {
    id: "ev:ssh-a",
    type: "evidence_ssh",
    label: "SSH 爆破记录",
    layer: "L3",
    total: 312,
    attempts: 312,
    level: "high",
    evidence_bits: ["312 次失败认证", "字典 top-500", "22:00-02:00 集中"],
    summary: "token.db：针对 root/admin 的字典爆破，成功率 0.3%。",
  },
  {
    id: "ev:honeypot-a",
    type: "evidence_honeypot",
    label: "蜜点命中",
    layer: "L3",
    total: 2,
    level: "high",
    evidence_bits: ["假路由表被读取", "伪造共享被挂载"],
    summary: "bot_results：命中 2 个蜜点，读取假路由表并尝试挂载伪造共享。",
  },
  {
    id: "ev:trigger-a",
    type: "evidence_trigger",
    label: "Token 触发",
    layer: "L3",
    total: 3,
    level: "critical",
    evidence_bits: ["唯一水印被外发", "触发时间 03:12"],
    summary: "安全 Token 被外部请求携带外发，确认数据外泄路径。",
  },
  {
    id: "ev:sec-a",
    type: "evidence_security",
    label: "安全日志",
    layer: "L3",
    total: 47,
    level: "medium",
    evidence_bits: ["47 条告警", "横向扫描 3 网段"],
    summary: "内网扫描 10.20.0.0/16 等三个网段，命中边界告警。",
  },
  {
    id: "ev:web-a",
    type: "evidence_honeypot",
    label: "Web 行为画像",
    layer: "L3",
    total: 26,
    level: "medium",
    evidence_bits: ["目录爆破 26 次", "UA: HeadlessChrome"],
    summary: "Web 侧目录爆破与表单填充行为，UA 为无头浏览器。",
  },
  {
    id: "tool:hydra",
    type: "tool",
    label: "Hydra 9.5",
    layer: "L3",
    tool_label: "爆破工具",
    usage_count: 18,
    detail: "SSH 爆破工具，字典加载特征与默认并发 16 线程一致。",
  },
  {
    id: "tool:sqlmap",
    type: "tool",
    label: "sqlmap 1.8",
    layer: "L3",
    tool_label: "注入工具",
    usage_count: 7,
    detail: "对登录接口做布尔盲注探测，payload 特征匹配 sqlmap 默认模板。",
  },
  {
    id: "ev:ssh-b",
    type: "evidence_ssh",
    label: "代理侧 SSH 记录",
    layer: "L3",
    total: 96,
    attempts: 96,
    level: "high",
    evidence_bits: ["96 次中转会话", "出口 IP 轮换 5 次"],
    summary: "代理侧观测到 96 次中转 SSH 会话，出口 IP 轮换频繁。",
  },
  {
    id: "ev:bot-b",
    type: "evidence_trigger",
    label: "蜜罐 Bot 检测",
    layer: "L3",
    total: 5,
    level: "high",
    evidence_bits: ["5 次交互", "自动化节奏 40s"],
    summary: "蜜罐侧判定为自动化 Bot：交互间隔恒定 40 秒。",
  },
  {
    id: "ev:web-b",
    type: "evidence_honeypot",
    label: "目录爆破记录",
    layer: "L3",
    total: 41,
    level: "medium",
    evidence_bits: ["41 次目录请求", "备份文件探测"],
    summary: "对 /backup、/.git 等敏感路径探测。",
  },
  {
    id: "tool:msf",
    type: "tool",
    label: "Metasploit",
    layer: "L3",
    tool_label: "渗透框架",
    usage_count: 3,
    detail: "利用 ssh_enumusers 模块枚举有效账户。",
  },
  {
    id: "ev:sec-c",
    type: "evidence_security",
    label: "端口扫描日志",
    layer: "L3",
    total: 8,
    level: "low",
    evidence_bits: ["8 次扫描", "SYN 半开"],
    summary: "SYN 半开扫描，目标为常见端口段。",
  },
  {
    id: "ev:web-c",
    type: "evidence_honeypot",
    label: "服务探测记录",
    layer: "L3",
    total: 12,
    level: "low",
    evidence_bits: ["12 次版本探测", "无攻击载荷"],
    summary: "仅做服务版本探测，未见后续攻击载荷。",
  },
  {
    id: "tool:nmap",
    type: "tool",
    label: "Nmap 7.94",
    layer: "L3",
    tool_label: "扫描工具",
    usage_count: 8,
    detail: "版本探测模板 -sV，默认速率。",
  },

  // ---- L4 意图与处置 ----
  {
    id: "intent:steal",
    type: "intent",
    label: "数据窃取",
    layer: "L4",
    intent_label: "数据窃取",
    confidence: 0.86,
    evidence_bits: ["Token 外发", "假路由表读取", "备份目录探测"],
  },
  {
    id: "target:findb",
    type: "target",
    label: "财务数据库",
    layer: "L4",
    detail: "10.20.8.0/24 网段 Oracle 集群，含账务与凭证数据。",
  },
  {
    id: "action:block-a",
    type: "action",
    label: "封禁并加固",
    layer: "L4",
    level: "high",
    detail: "边界封禁该 IP 段，轮换被命中的 Token 与 root 口令，加固 SSH 策略。",
  },
  {
    id: "intent:lateral",
    type: "intent",
    label: "横向渗透",
    layer: "L4",
    intent_label: "横向渗透",
    evidence_bits: ["网段扫描", "账户枚举", "代理中转"],
  },
  {
    id: "target:ad",
    type: "target",
    label: "域控服务器",
    layer: "L4",
    detail: "10.20.1.10 域控，扫描路径中的高价值目标。",
  },
  {
    id: "action:isolate-b",
    type: "action",
    label: "隔离观察",
    layer: "L4",
    level: "high",
    detail: "将代理 VPS 段加入观察名单，联动出口侧抓包取证。",
  },
  {
    id: "intent:probe",
    type: "intent",
    label: "踩点侦察",
    layer: "L4",
    intent_label: "踩点侦察",
    evidence_bits: ["端口扫描", "版本探测", "无载荷"],
  },
  {
    id: "action:watch-c",
    type: "action",
    label: "持续关注",
    layer: "L4",
    level: "low",
    detail: "暂不处置，保持监控，出现载荷立即升级。",
  },
];

// 关联 IP 的增量邻居（展开时才进入图）。
const EXPAND_NODES: TraceNode[] = [
  {
    id: "ip:203.0.113.18",
    type: "related_ip",
    label: "203.0.113.18",
    layer: "L1",
    geo: "日本名古屋",
    asn: "AS2516",
    risk_score: 47,
    risk_level: "medium",
    relation_kinds: ["ja4"],
    expandable: 0,
    session_count: 6,
    summary: "JA4 指纹与研判对象一致，仅出现于夜间窗口。",
  },
  {
    id: "ip:203.0.113.52",
    type: "related_ip",
    label: "203.0.113.52",
    layer: "L1",
    geo: "日本大阪",
    asn: "AS2516",
    risk_score: 44,
    risk_level: "medium",
    relation_kinds: ["proxy_type"],
    expandable: 0,
    session_count: 5,
    summary: "共用同一 SOCKS5 出口，无直接攻击行为。",
  },
  {
    id: "ip:198.51.100.44",
    type: "tool_peer",
    label: "198.51.100.44",
    layer: "L1",
    geo: "新加坡",
    asn: "AS9506",
    risk_score: 55,
    risk_level: "medium",
    session_count: 8,
    summary: "候选簇成员：证书复用且爆破字典部分重合。",
  },
  {
    id: "ev:web-shared",
    type: "evidence_honeypot",
    label: "共用扫描证据",
    layer: "L3",
    total: 9,
    level: "low",
    evidence_bits: ["9 次路径探测", "同 UA"],
    summary: "多个关联 IP 共用的目录探测行为，UA 一致。",
  },
  {
    id: "ip:203.0.113.55",
    type: "related_ip",
    label: "203.0.113.55",
    layer: "L1",
    geo: "日本东京",
    asn: "AS2516",
    risk_score: 49,
    risk_level: "medium",
    relation_kinds: ["cluster"],
    expandable: 0,
    session_count: 7,
    summary: "候选簇成员，行为模式与研判对象重合度 0.71。",
  },
  {
    id: "ip:203.0.113.56",
    type: "related_ip",
    label: "203.0.113.56",
    layer: "L1",
    geo: "日本东京",
    asn: "AS2516",
    risk_score: 51,
    risk_level: "medium",
    relation_kinds: ["ssh_attack"],
    expandable: 0,
    session_count: 9,
    summary: "同窗口爆破 31 次，字典前 100 项重合。",
  },
  {
    id: "cred:guest/guest",
    type: "credential",
    label: "guest / guest",
    layer: "L1",
    attempts: 88,
    detail: "弱口令尝试，账户已禁用，无实质风险。",
  },
];

// 团伙成员下钻与工具样本下钻。
const DRILL_NODES: TraceNode[] = [
  {
    id: "ip:192.0.2.101",
    type: "family_member",
    label: "192.0.2.101",
    layer: "L1",
    geo: "越南河内",
    asn: "AS45899",
    risk_score: 71,
    risk_level: "high",
    family: "f-2209",
    family_confidence: 0.9,
    session_count: 38,
    summary: "团伙核心成员，承载主要爆破任务。",
  },
  {
    id: "ip:192.0.2.117",
    type: "family_member",
    label: "192.0.2.117",
    layer: "L1",
    geo: "泰国曼谷",
    asn: "AS45758",
    risk_score: 63,
    risk_level: "medium",
    family: "f-2209",
    family_confidence: 0.83,
    session_count: 19,
    summary: "轮换节点，每 72 小时更换出口。",
  },
  {
    id: "ip:192.0.2.140",
    type: "family_member",
    label: "192.0.2.140",
    layer: "L1",
    geo: "马来西亚吉隆坡",
    asn: "AS4788",
    risk_score: 60,
    risk_level: "medium",
    family: "f-2209",
    family_confidence: 0.79,
    session_count: 14,
    summary: "低频节点，仅承担踩点任务。",
  },
  {
    id: "ip:192.0.2.153",
    type: "family_member",
    label: "192.0.2.153",
    layer: "L1",
    geo: "印尼雅加达",
    asn: "AS7713",
    risk_score: 67,
    risk_level: "medium",
    family: "f-2209",
    family_confidence: 0.85,
    session_count: 25,
    summary: "Web 侧主力，UA 与无头浏览器特征一致。",
  },
  {
    id: "ip:192.0.2.188",
    type: "family_member",
    label: "192.0.2.188",
    layer: "L1",
    geo: "菲律宾马尼拉",
    asn: "AS9299",
    risk_score: 58,
    risk_level: "medium",
    family: "f-2209",
    family_confidence: 0.76,
    session_count: 11,
    summary: "新晋成员，9 月下旬才加入调度。",
  },
  {
    id: "sample:hydra-01",
    type: "evidence_ssh",
    label: "样本 #0142",
    layer: "L3",
    total: 1,
    level: "medium",
    detail: "SSH banner: SSH-2.0-OpenSSH_8.9p1，伪装 Ubuntu 默认。",
  },
  {
    id: "sample:hydra-02",
    type: "evidence_ssh",
    label: "样本 #0179",
    layer: "L3",
    total: 1,
    level: "medium",
    detail: "并发 16 线程、超时 12s，Hydra 默认参数组合。",
  },
  {
    id: "sample:hydra-03",
    type: "evidence_ssh",
    label: "样本 #0203",
    layer: "L3",
    total: 1,
    level: "low",
    detail: "字典 rockyou-top500 切片，第 3 段重合。",
  },
  {
    id: "sample:hydra-04",
    type: "evidence_ssh",
    label: "样本 #0211",
    layer: "L3",
    total: 1,
    level: "low",
    detail: "目标轮换间隔 40s，与 Bot-66 会话周期一致。",
  },
];

// owner 标记初始边归属：查询某对象时取 owner ∈ {该对象, shared}。
const RAW_EDGES: (TraceEdge & { owner: Owner })[] = [
  // 对象 A：203.0.113.66 的初始视图
  { id: "eA:01", owner: "A", source: "ip:198.51.100.23", target: "group:scarlet-7", kind: "group_id", label: "同团伙指纹", strength: 0.9 },
  { id: "eA:02", owner: "A", source: "ip:198.51.100.23", target: "family:f-2209", kind: "algorithmic_family", label: "同算法家族", strength: 0.88 },
  { id: "eA:03", owner: "A", source: "ip:198.51.100.87", target: "family:f-2209", kind: "algorithmic_family", label: "同算法家族", strength: 0.81 },
  { id: "eA:04", owner: "A", source: "ip:203.0.113.4", target: "ip:203.0.113.66", kind: "ja4", label: "同 JA4 指纹", strength: 0.62 },
  { id: "eA:05", owner: "A", source: "ip:203.0.113.4", target: "ip:203.0.113.66", kind: "proxy_type", label: "同代理出口", strength: 0.55 },
  { id: "eA:06", owner: "A", source: "ip:203.0.113.9", target: "tool:hydra", kind: "tool_usage", label: "同工具指纹", strength: 0.64 },
  { id: "eA:07", owner: "A", source: "ip:198.51.100.23", target: "ip:203.0.113.66", kind: "proxy_type", label: "代理中转", strength: 0.83 },
  { id: "eA:08", owner: "A", source: "ip:198.51.100.87", target: "ip:203.0.113.66", kind: "cluster", label: "同候选簇", strength: 0.7 },
  { id: "eA:09", owner: "A", source: "ip:203.0.113.66", target: "cred:root/admin", kind: "ssh_attack", label: "口令爆破", strength: 0.86 },
  { id: "eA:10", owner: "A", source: "ip:203.0.113.66", target: "ev:ssh-a", kind: "ssh_attack", label: "SSH 爆破", strength: 0.95 },
  { id: "eA:11", owner: "A", source: "ip:203.0.113.66", target: "ev:honeypot-a", kind: "honeypot_hit", label: "蜜点命中", strength: 0.9 },
  { id: "eA:12", owner: "A", source: "ip:203.0.113.66", target: "ev:trigger-a", kind: "trigger", label: "Token 触发", strength: 0.93 },
  { id: "eA:13", owner: "A", source: "ip:203.0.113.66", target: "ev:sec-a", kind: "watch", label: "安全日志", strength: 0.72 },
  { id: "eA:14", owner: "A", source: "ip:203.0.113.66", target: "ev:web-a", kind: "honeypot_hit", label: "Web 行为", strength: 0.68 },
  { id: "eA:15", owner: "A", source: "ip:203.0.113.66", target: "tool:hydra", kind: "tool_usage", label: "使用工具", strength: 0.87 },
  { id: "eA:16", owner: "A", source: "ip:203.0.113.66", target: "tool:sqlmap", kind: "tool_usage", label: "使用工具", strength: 0.66 },
  { id: "eA:17", owner: "A", source: "ip:203.0.113.66", target: "intent:steal", kind: "intent_link", label: "意图关联", strength: 0.86 },
  { id: "eA:18", owner: "A", source: "intent:steal", target: "target:findb", kind: "intent_link", label: "瞄准目标", strength: 0.74 },
  { id: "eA:19", owner: "A", source: "intent:steal", target: "action:block-a", kind: "dispose", label: "处置建议", strength: 0.8 },
  { id: "eA:20", owner: "A", source: "ev:trigger-a", target: "intent:steal", kind: "intent_link", label: "证据支撑", strength: 0.9 },
  { id: "eA:21", owner: "A", source: "bot:bot-66", target: "ip:203.0.113.66", kind: "group_id", label: "设备指纹", strength: 0.84 },
  { id: "eA:22", owner: "A", source: "group:scarlet-7", target: "bot:bot-66", kind: "group_id", label: "调度关系", strength: 0.78 },
  { id: "eA:23", owner: "A", source: "family:f-2209", target: "ip:203.0.113.66", kind: "algorithmic_family", label: "同算法家族", strength: 0.87 },

  // 对象 B：198.51.100.23 的初始视图
  { id: "eB:01", owner: "B", source: "ip:198.51.100.87", target: "family:f-2209", kind: "algorithmic_family", label: "同算法家族", strength: 0.81 },
  { id: "eB:02", owner: "B", source: "ip:203.0.113.31", target: "ip:198.51.100.23", kind: "cluster", label: "同候选簇", strength: 0.66 },
  { id: "eB:03", owner: "B", source: "ip:203.0.113.31", target: "ip:198.51.100.23", kind: "ssh_attack", label: "同窗口爆破", strength: 0.58 },
  { id: "eB:04", owner: "B", source: "ip:198.51.100.23", target: "cred:oracle/scott", kind: "ssh_attack", label: "账户爆破", strength: 0.77 },
  { id: "eB:05", owner: "B", source: "ip:198.51.100.23", target: "ev:ssh-b", kind: "ssh_attack", label: "中转会话", strength: 0.88 },
  { id: "eB:06", owner: "B", source: "ip:198.51.100.23", target: "ev:bot-b", kind: "trigger", label: "蜜罐检测", strength: 0.82 },
  { id: "eB:07", owner: "B", source: "ip:198.51.100.23", target: "ev:web-b", kind: "honeypot_hit", label: "目录爆破", strength: 0.71 },
  { id: "eB:08", owner: "B", source: "ip:198.51.100.23", target: "tool:msf", kind: "tool_usage", label: "使用工具", strength: 0.69 },
  { id: "eB:09", owner: "B", source: "ip:198.51.100.23", target: "intent:lateral", kind: "intent_link", label: "意图关联", strength: 0.78 },
  { id: "eB:10", owner: "B", source: "intent:lateral", target: "target:ad", kind: "intent_link", label: "瞄准目标", strength: 0.7 },
  { id: "eB:11", owner: "B", source: "intent:lateral", target: "action:isolate-b", kind: "dispose", label: "处置建议", strength: 0.81 },
  { id: "eB:12", owner: "B", source: "bot:bot-b", target: "ip:198.51.100.23", kind: "group_id", label: "设备指纹", strength: 0.8 },
  { id: "eB:13", owner: "B", source: "group:scarlet-7", target: "bot:bot-b", kind: "group_id", label: "调度关系", strength: 0.75 },
  { id: "eB:14", owner: "B", source: "family:f-2209", target: "ip:198.51.100.23", kind: "algorithmic_family", label: "同算法家族", strength: 0.88 },
  { id: "eB:15", owner: "B", source: "ev:ssh-b", target: "intent:lateral", kind: "intent_link", label: "证据支撑", strength: 0.74 },

  // 对象 C：203.0.113.7 的初始视图
  { id: "eC:01", owner: "C", source: "bot:scanner-nmap", target: "ip:203.0.113.7", kind: "group_id", label: "设备指纹", strength: 0.76 },
  { id: "eC:02", owner: "C", source: "ip:203.0.113.4", target: "ip:203.0.113.7", kind: "ja4", label: "同 JA4 指纹", strength: 0.6 },
  { id: "eC:03", owner: "C", source: "ip:203.0.113.7", target: "ev:sec-c", kind: "watch", label: "扫描日志", strength: 0.7 },
  { id: "eC:04", owner: "C", source: "ip:203.0.113.7", target: "ev:web-c", kind: "honeypot_hit", label: "版本探测", strength: 0.64 },
  { id: "eC:05", owner: "C", source: "ip:203.0.113.7", target: "tool:nmap", kind: "tool_usage", label: "使用工具", strength: 0.85 },
  { id: "eC:06", owner: "C", source: "ip:203.0.113.7", target: "intent:probe", kind: "intent_link", label: "意图关联", strength: 0.66 },
  { id: "eC:07", owner: "C", source: "intent:probe", target: "action:watch-c", kind: "dispose", label: "处置建议", strength: 0.6 },
];

// 展开边：related_ip 的隐藏邻居。
const EXPAND_EDGES: TraceEdge[] = [
  { id: "eX:01", source: "ip:203.0.113.4", target: "ip:203.0.113.18", kind: "ja4", label: "同 JA4 指纹", strength: 0.61 },
  { id: "eX:02", source: "ip:203.0.113.4", target: "ip:203.0.113.52", kind: "proxy_type", label: "同代理出口", strength: 0.54 },
  { id: "eX:03", source: "ip:203.0.113.4", target: "ip:198.51.100.44", kind: "cluster", label: "同候选簇", strength: 0.48 },
  { id: "eX:04", source: "ip:203.0.113.4", target: "ev:web-shared", kind: "honeypot_hit", label: "共用行为", strength: 0.42 },
  { id: "eX:05", source: "ip:203.0.113.31", target: "ip:203.0.113.55", kind: "cluster", label: "同候选簇", strength: 0.57 },
  { id: "eX:06", source: "ip:203.0.113.31", target: "ip:203.0.113.56", kind: "ssh_attack", label: "同窗口爆破", strength: 0.52 },
  { id: "eX:07", source: "ip:203.0.113.31", target: "cred:guest/guest", kind: "ssh_attack", label: "口令尝试", strength: 0.46 },
];

// 下钻边：团伙成员 / 工具样本。
const DRILL_EDGES: TraceEdge[] = [
  { id: "eD:01", source: "group:scarlet-7", target: "ip:192.0.2.101", kind: "group_id", label: "团伙成员", strength: 0.9 },
  { id: "eD:02", source: "group:scarlet-7", target: "ip:192.0.2.117", kind: "group_id", label: "团伙成员", strength: 0.83 },
  { id: "eD:03", source: "group:scarlet-7", target: "ip:192.0.2.140", kind: "group_id", label: "团伙成员", strength: 0.76 },
  { id: "eD:04", source: "group:scarlet-7", target: "ip:192.0.2.153", kind: "group_id", label: "团伙成员", strength: 0.85 },
  { id: "eD:05", source: "group:scarlet-7", target: "ip:192.0.2.188", kind: "group_id", label: "团伙成员", strength: 0.7 },
  { id: "eD:06", source: "tool:hydra", target: "sample:hydra-01", kind: "tool_usage", label: "命中样本", strength: 0.72 },
  { id: "eD:07", source: "tool:hydra", target: "sample:hydra-02", kind: "tool_usage", label: "命中样本", strength: 0.68 },
  { id: "eD:08", source: "tool:hydra", target: "sample:hydra-03", kind: "tool_usage", label: "命中样本", strength: 0.55 },
  { id: "eD:09", source: "tool:hydra", target: "sample:hydra-04", kind: "tool_usage", label: "命中样本", strength: 0.52 },
];

const VERDICTS: Record<string, TraceVerdict> = {
  "203.0.113.66": {
    ip: "203.0.113.66",
    identity: "Bot · Headless Chrome",
    risk_score: 86,
    risk_level: "high",
    risk_hint: "高危",
    conclusion:
      "来自东京的自动化攻击源：经新加坡 SOCKS5 代理中转，使用 Hydra 对 SSH 实施字典爆破并借 sqlmap 探测注入点，命中蜜点两次、Token 外发三次，属 Scarlet-7 团伙 f-2209 家族的数据窃取前置行动。",
    intent_categories: [
      { id: "steal", label: "数据窃取", color: "#f97316", confidence: 0.86, evidence_bits: ["Token 外发 3 次", "假路由表被读取", "备份目录探测"] },
      { id: "brute", label: "口令爆破", color: "#ef4444", confidence: 0.92, evidence_bits: ["SSH 失败认证 312 次", "root/admin 字典命中"] },
      { id: "recon", label: "内网踩点", color: "#eab308", confidence: 0.64, evidence_bits: ["扫描 3 个网段", "目录爆破 26 次"] },
    ],
    tools: [
      { id: "hydra", label: "Hydra 9.5", category: "爆破", usage_count: 18 },
      { id: "sqlmap", label: "sqlmap 1.8", category: "注入", usage_count: 7 },
    ],
    family: { label: "f-2209", member_count: 7, confidence: 0.87 },
    action: {
      label: "封禁并加固",
      level: "high",
      detail: "边界封禁该 IP 段，轮换被命中的 Token 与 root 口令，加固 SSH 策略。",
    },
    from: {
      geo: "日本东京 · AS2516",
      asn: "AS2516 (BIGLOBE)",
      proxy_types: ["SOCKS5"],
      origin_ip_candidates: ["198.51.100.23 (置信 0.83)"],
    },
    activity: {
      first_seen: "2026-09-05 01:47",
      last_seen: "2026-09-27 22:10",
      session_count: 120,
      evidence_count: 390,
    },
    analyst_conclusion: {
      analyst_conclusion: "确认为团伙前置节点，建议纳入封禁清单并追查代理上游。",
      updated_at: "2026-09-27 23:05",
    },
  },
  "198.51.100.23": {
    ip: "198.51.100.23",
    identity: "VPS · 代理控制节点",
    risk_score: 78,
    risk_level: "high",
    risk_hint: "高危",
    conclusion:
      "新加坡 VPS，同时承担 f-2209 家族的 SOCKS5 代理中转与账户爆破任务：96 次中转会话伴随出口轮换，蜜罐侧判定为 40 秒周期自动化 Bot，指向域控的横向渗透企图。",
    intent_categories: [
      { id: "lateral", label: "横向渗透", color: "#a855f7", confidence: 0.78, evidence_bits: ["网段扫描", "账户枚举", "代理中转 96 次"] },
      { id: "brute", label: "口令爆破", color: "#ef4444", confidence: 0.71, evidence_bits: ["oracle/scott 爆破 312 次"] },
    ],
    tools: [{ id: "msf", label: "Metasploit", category: "渗透框架", usage_count: 3 }],
    family: { label: "f-2209", member_count: 7, confidence: 0.88 },
    action: {
      label: "隔离观察",
      level: "high",
      detail: "将该 VPS 段加入观察名单，联动出口侧抓包取证，暂缓直接封禁以保留证据链。",
    },
    from: {
      geo: "新加坡 · AS9506",
      asn: "AS9506 (Vodaphone)",
      proxy_types: ["SOCKS5"],
      origin_ip_candidates: ["192.0.2.101 (置信 0.74)"],
    },
    activity: {
      first_seen: "2026-09-03 14:20",
      last_seen: "2026-09-26 02:35",
      session_count: 41,
      evidence_count: 142,
    },
  },
  "203.0.113.7": {
    ip: "203.0.113.7",
    identity: "扫描器 · Nmap",
    risk_score: 42,
    risk_level: "medium",
    risk_hint: "中危",
    conclusion:
      "东京扫描源：仅做 SYN 端口扫描与服务版本探测，无爆破与攻击载荷，与 203.0.113.4 共享 JA4 指纹。判定为攻击前踩点或搜索引擎测绘行为，暂列持续关注。",
    intent_categories: [
      { id: "probe", label: "踩点侦察", color: "#38bdf8", confidence: 0.66, evidence_bits: ["端口扫描 8 次", "版本探测 12 次", "无载荷"] },
    ],
    tools: [{ id: "nmap", label: "Nmap 7.94", category: "扫描", usage_count: 8 }],
    action: {
      label: "持续关注",
      level: "low",
      detail: "暂不处置，保持监控，一旦出现攻击载荷立即升级响应。",
    },
    from: {
      geo: "日本东京 · AS2516",
      asn: "AS2516 (BIGLOBE)",
      proxy_types: [],
      origin_ip_candidates: [],
    },
    activity: {
      first_seen: "2026-09-18 09:02",
      last_seen: "2026-09-25 17:40",
      session_count: 8,
      evidence_count: 20,
    },
  },
};

const ALL_NODES = [...RAW_NODES, ...EXPAND_NODES, ...DRILL_NODES];
const NODE_INDEX = new Map(ALL_NODES.map((n) => [n.id, n]));

export const QUERIABLE_IPS = ["203.0.113.66", "198.51.100.23", "203.0.113.7"];

export type FetchResult = {
  subgraph: TraceSubgraph;
  addedNodes: TraceNode[];
  addedEdges: TraceEdge[];
};

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

// 时间窗对证据量与弱证据边做缩放/过滤，模拟 v2 按 range 重建子图。
function applyRange(nodes: TraceNode[], edges: TraceEdge[], range: TraceTimeRange) {
  const s = RANGE_SCALE[range];
  const scaledNodes = nodes.map((n) => {
    if (!n.type.startsWith("evidence")) return n;
    return {
      ...n,
      total: Math.max(1, Math.round((n.total ?? 1) * s)),
      attempts: n.attempts ? Math.max(1, Math.round(n.attempts * s)) : undefined,
    };
  });
  const scaledEdges =
    range === "24h"
      ? edges.filter((e) => e.strength >= 0.45)
      : range === "7d"
        ? edges.filter((e) => e.strength >= 0.35)
        : edges;
  return { nodes: scaledNodes, edges: scaledEdges };
}

function buildVerdict(ip: string, range: TraceTimeRange): TraceVerdict {
  const v = VERDICTS[ip] ?? VERDICTS["203.0.113.66"];
  if (range === "all") return v;
  const s = RANGE_SCALE[range];
  return {
    ...v,
    activity: {
      ...v.activity,
      session_count: Math.max(1, Math.round(v.activity.session_count * s)),
      evidence_count: Math.max(1, Math.round(v.activity.evidence_count * s)),
    },
    intent_categories: v.intent_categories.map((c) => ({
      ...c,
      confidence: Math.max(0.3, Math.round(c.confidence * (0.7 + s * 0.3) * 100) / 100),
    })),
  };
}

// 按对象 owner 抽取初始视图（对齐 v2 GraphBuilder 的 _build_ip_subgraph）。
// assetHint：来自网络拓扑的资产信息。演示 IP 库未命中时，用资产画像
// 构建一个“待接入”的基础子图；接服务端后统一走真实 subgraph 端点。
export async function fetchSubgraph(
  ip: string,
  range: TraceTimeRange = "all",
  assetHint?: AssetHint,
): Promise<FetchResult> {
  await delay(280 + Math.random() * 240);
  const focusId = `ip:${ip}`;
  if (!VERDICTS[ip]) {
    if (!assetHint) throw new Error(`未收录 IP：${ip}（可输入拓扑资产 IP 或候选列表中的地址）`);
    const subgraph = buildAssetSubgraph(assetHint, range);
    return { subgraph, addedNodes: subgraph.nodes, addedEdges: subgraph.edges };
  }
  const owner: Owner = ip === "203.0.113.66" ? "A" : ip === "198.51.100.23" ? "B" : "C";
  const edges = RAW_EDGES.filter((e) => e.owner === owner || e.owner === "shared").map(
    ({ owner: _owner, ...rest }) => rest,
  );
  const ids = new Set<string>();
  for (const e of edges) {
    ids.add(e.source);
    ids.add(e.target);
  }
  if (!NODE_INDEX.has(focusId)) throw new Error(`未收录 IP：${ip}`);
  const nodes = [...ids].map((id) => NODE_INDEX.get(id)!).filter(Boolean);
  const scoped = applyRange(nodes, edges, range);
  return {
    subgraph: {
      focus_ip: focusId,
      nodes: scoped.nodes,
      edges: scoped.edges,
      combos: [
        { id: "family:f-2209", type: "family_cluster", label: "家族 f-2209", member_count: 7 },
      ],
      verdict: buildVerdict(ip, range),
    },
    addedNodes: scoped.nodes,
    addedEdges: scoped.edges,
  };
}

// 拓扑资产 → 基础溯源子图（演示：仅资产画像 + 待接入占位；
// 服务端就绪后由 /api/graph/subgraph?ip={ip} 的真实构建替代）。
function buildAssetSubgraph(
  asset: AssetHint,
  range: TraceTimeRange,
): TraceSubgraph {
  const s = RANGE_SCALE[range];
  const focus: TraceNode = {
    id: `ip:${asset.ip}`,
    type: "focus_ip",
    label: asset.ip,
    layer: "L2",
    geo: "内网",
    asn: "-",
    identity: asset.type,
    risk_score: asset.risk ? 72 : 35,
    risk_level: asset.risk ? "high" : "medium",
    is_proxy: false,
    session_count: Math.max(1, Math.round(18 * s)),
    first_seen: "-",
    last_seen: "-",
    attack_methods: [],
    summary: `内网资产「${asset.name}」：${asset.subnet} / ${asset.os}，开放端口 ${
      asset.ports.length ? asset.ports.join("、") : "未观测"
    }。${asset.risk ? "已被标记为风险资产。" : ""}`,
  };
  const pending: TraceNode = {
    id: `ev:pending-${asset.ip}`,
    type: "evidence_security",
    label: "证据待接入",
    layer: "L3",
    total: 0,
    level: "low",
    detail:
      "该资产尚未接入溯源数据源（token.db / 蜜点 / 安全日志）。服务端就绪后此处将展示真实证据链。",
  };
  const edges: TraceEdge[] = [
    {
      id: `eP:${asset.ip}`,
      source: focus.id,
      target: pending.id,
      kind: "watch",
      label: "证据待接入",
      strength: 0.3,
    },
  ];
  return {
    focus_ip: focus.id,
    nodes: [focus, pending],
    edges,
    combos: [],
    verdict: {
      ip: asset.ip,
      identity: `${asset.type} · ${asset.name}`,
      risk_score: asset.risk ? 72 : 35,
      risk_level: asset.risk ? "high" : "medium",
      risk_hint: asset.risk ? "高危" : "中危",
      conclusion: `内网资产「${asset.name}」（${asset.ip}，${asset.subnet}）当前无外部攻击关联证据；${
        asset.risk
          ? "但拓扑侧已标记为风险资产，建议持续关注并在蜜点部署中加强覆盖。"
          : "风险画像平稳，建议纳入例行监控。"
      }`,
      intent_categories: [],
      tools: [],
      action: {
        label: asset.risk ? "加强布防" : "例行监控",
        level: asset.risk ? "high" : "low",
        detail: asset.risk
          ? "跳转蜜点部署，在该资产所在网段补充诱捕节点。"
          : "保持监控，出现攻击证据后再升级研判。",
      },
      from: { geo: `内网 · ${asset.subnet}`, asn: "-", proxy_types: [], origin_ip_candidates: [] },
      activity: {
        first_seen: "-",
        last_seen: "-",
        session_count: Math.max(1, Math.round(18 * s)),
        evidence_count: 0,
      },
    },
  };
}

// 展开关联 IP：拉取该 IP 的增量邻居（对齐 v2 expandIpNode → fetchSubgraph）。
export async function expandIp(
  ip: string,
  existingIds: Set<string>,
): Promise<FetchResult> {
  await delay(220 + Math.random() * 180);
  const nodeId = `ip:${ip}`;
  const edges = EXPAND_EDGES.filter(
    (e) => e.source === nodeId || e.target === nodeId,
  );
  const fresh = edges.filter(
    (e) => !existingIds.has(e.source) || !existingIds.has(e.target),
  );
  const ids = new Set<string>();
  for (const e of fresh) {
    ids.add(e.source);
    ids.add(e.target);
  }
  const nodes = [...ids]
    .map((id) => NODE_INDEX.get(id)!)
    .filter((n) => n && !existingIds.has(n.id));
  return {
    subgraph: {
      focus_ip: nodeId,
      nodes,
      edges: fresh,
      combos: [],
      verdict: buildVerdict(ip, "all"),
    },
    addedNodes: nodes,
    addedEdges: fresh,
  };
}

// 下钻：团伙成员 / 工具命中样本（对齐 v2 /api/graph/node-drill）。
export async function drillNode(
  kind: DrillKind,
  nodeId: string,
  existingIds: Set<string>,
): Promise<FetchResult> {
  await delay(220 + Math.random() * 160);
  const edges = DRILL_EDGES.filter(
    (e) =>
      kind === "group"
        ? e.source === nodeId && e.kind === "group_id"
        : e.source === nodeId && e.kind === "tool_usage",
  );
  const fresh = edges.filter(
    (e) => !existingIds.has(e.source) || !existingIds.has(e.target),
  );
  const ids = new Set<string>();
  for (const e of fresh) {
    ids.add(e.source);
    ids.add(e.target);
  }
  const nodes = [...ids]
    .map((id) => NODE_INDEX.get(id)!)
    .filter((n) => n && !existingIds.has(n.id));
  return {
    subgraph: {
      focus_ip: nodeId,
      nodes,
      edges: fresh,
      combos: [],
      verdict: buildVerdict("203.0.113.66", "all"),
    },
    addedNodes: nodes,
    addedEdges: fresh,
  };
}

// 初始演示图：保持旧接口兼容（默认查主对象 A）。
export const traceSubgraph: TraceSubgraph = {
  focus_ip: "ip:203.0.113.66",
  nodes: RAW_NODES.filter((n) =>
    ["group:scarlet-7", "family:f-2209", "bot:bot-66", "ip:198.51.100.23", "ip:198.51.100.87", "ip:203.0.113.4", "ip:203.0.113.9", "cred:root/admin", "ip:203.0.113.66", "ev:ssh-a", "ev:honeypot-a", "ev:trigger-a", "ev:sec-a", "ev:web-a", "tool:hydra", "tool:sqlmap", "intent:steal", "target:findb", "action:block-a"].includes(n.id),
  ),
  edges: RAW_EDGES.filter((e) => e.owner === "A").map(({ owner: _owner, ...rest }) => rest),
  combos: [
    { id: "family:f-2209", type: "family_cluster", label: "家族 f-2209", member_count: 7 },
  ],
  verdict: VERDICTS["203.0.113.66"],
};
