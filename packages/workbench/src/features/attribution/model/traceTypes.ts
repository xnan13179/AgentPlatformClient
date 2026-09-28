export type TraceLayer = "L0" | "L1" | "L2" | "L3" | "L4";

export type TraceNodeType =
  | "focus_ip"
  | "attacker"
  | "family_cluster"
  | "bot_identity"
  | "controlled_ip"
  | "family_member"
  | "related_ip"
  | "tool_peer"
  | "credential"
  | "tool"
  | "evidence_ssh"
  | "evidence_honeypot"
  | "evidence_trigger"
  | "evidence_security"
  | "intent"
  | "target"
  | "action";

export type TraceNode = {
  id: string;
  type: TraceNodeType;
  label: string;
  layer: TraceLayer;
  combo?: string;
  geo?: string;
  asn?: string;
  identity?: string;
  risk_score?: number;
  risk_level?: "low" | "medium" | "high" | "critical";
  is_proxy?: boolean;
  proxy_types?: string[];
  family?: string;
  family_label?: string;
  family_confidence?: number;
  member_count?: number;
  session_count?: number;
  first_seen?: string;
  last_seen?: string;
  summary?: string;
  tool_label?: string;
  usage_count?: number;
  intent_label?: string;
  attack_methods?: string[];
  browser?: string;
  os?: string;
  origin_ip?: string;
  relation_kinds?: string[];
  detail?: string;
  evidence_bits?: string[];
  total?: number;
  attempts?: number;
  level?: string;
  expandable?: number;
  confidence?: number;
};

export type TraceEdge = {
  id: string;
  source: string;
  target: string;
  kind: string;
  label?: string;
  strength: number;
  evidence?: string;
};

export type TraceCombo = {
  id: string;
  type: "family_cluster";
  label: string;
  member_count: number;
};

export type TraceVerdict = {
  ip: string;
  identity: string;
  risk_score: number;
  risk_level: string;
  risk_hint: string;
  conclusion: string;
  intent_categories: {
    id: string;
    label: string;
    color: string;
    confidence: number;
    evidence_bits: string[];
  }[];
  tools: { id: string; label: string; category: string; usage_count: number }[];
  family?: { label: string; member_count: number; confidence: number };
  action: { label: string; detail: string; level: string };
  from: {
    geo: string;
    asn: string;
    proxy_types: string[];
    origin_ip_candidates: string[];
  };
  activity: {
    first_seen: string;
    last_seen: string;
    session_count: number;
    evidence_count: number;
  };
  analyst_conclusion?: { analyst_conclusion: string; updated_at: string };
};

export type TraceSubgraph = {
  focus_ip: string;
  nodes: TraceNode[];
  edges: TraceEdge[];
  combos: TraceCombo[];
  verdict: TraceVerdict;
};

export type TraceTimeRange = "24h" | "7d" | "30d" | "all";

export const TIME_RANGE_LABELS: Record<TraceTimeRange, string> = {
  "24h": "24 小时",
  "7d": "7 天",
  "30d": "30 天",
  all: "全部",
};

// 一次展开/下钻引入的增量批次，用于撤销。
export type ExpandBatch = {
  key: string;
  label: string;
  nodeIds: string[];
  edgeIds: string[];
};

export type DrillKind = "group" | "tool";

export const RANGE_SCALE: Record<TraceTimeRange, number> = {
  "24h": 0.15,
  "7d": 0.4,
  "30d": 0.75,
  all: 1,
};

export const LAYERS: { key: TraceLayer; name: string; color: string }[] = [
  { key: "L0", name: "攻击者画像", color: "#ef4444" },
  { key: "L1", name: "受控基础设施", color: "#a78bfa" },
  { key: "L2", name: "研判对象", color: "#2dd4bf" },
  { key: "L3", name: "证据与工具", color: "#f59e0b" },
  { key: "L4", name: "意图与处置", color: "#38bdf8" },
];

export const LAYER_ORDER: Record<TraceLayer, number> = {
  L0: 0,
  L1: 1,
  L2: 2,
  L3: 3,
  L4: 4,
};

export const EDGE_KIND_LABELS: Record<string, string> = {
  algorithmic_family: "同算法家族",
  group_id: "同团伙指纹",
  ja4: "同 JA4 指纹",
  proxy_type: "同代理出口",
  certificate: "同证书复用",
  cluster: "同候选簇",
  ssh_attack: "SSH 爆破",
  honeypot_hit: "蜜点命中",
  tool_usage: "工具使用",
  trigger: "Token 触发",
  intent_link: "意图关联",
  dispose: "处置建议",
  watch: "关注对象",
};

export const TYPE_STYLE: Record<
  TraceNodeType,
  { size: number; color: string; icon: string; rank: number }
> = {
  focus_ip: { size: 56, color: "#2563eb", icon: "IP", rank: 0 },
  attacker: { size: 52, color: "#dc2626", icon: "伙", rank: 1 },
  family_cluster: { size: 52, color: "#dc2626", icon: "簇", rank: 2 },
  bot_identity: { size: 52, color: "#a855f7", icon: "Bot", rank: 3 },
  controlled_ip: { size: 44, color: "#16a34a", icon: "控", rank: 4 },
  family_member: { size: 42, color: "#16a34a", icon: "族", rank: 5 },
  related_ip: { size: 42, color: "#0ea5e9", icon: "联", rank: 6 },
  tool_peer: { size: 40, color: "#64748b", icon: "同", rank: 7 },
  credential: { size: 42, color: "#eab308", icon: "凭", rank: 8 },
  tool: { size: 42, color: "#ea580c", icon: "具", rank: 9 },
  evidence_ssh: { size: 38, color: "#8b5cf6", icon: "SSH", rank: 10 },
  evidence_honeypot: { size: 38, color: "#d946ef", icon: "蜜", rank: 11 },
  evidence_trigger: { size: 38, color: "#64748b", icon: "触", rank: 12 },
  evidence_security: { size: 38, color: "#475569", icon: "安", rank: 13 },
  intent: { size: 44, color: "#0891b2", icon: "意", rank: 14 },
  target: { size: 44, color: "#0d9488", icon: "靶", rank: 15 },
  action: { size: 46, color: "#475569", icon: "处", rank: 16 },
};

export const RISK_LABEL: Record<string, string> = {
  low: "低危",
  medium: "中危",
  high: "高危",
  critical: "严重",
};

export function edgeStroke(strength: number): string {
  if (strength >= 0.8) return "solid";
  if (strength >= 0.6) return "long-dash";
  return "dot";
}

export function edgeLabelVisible(strength: number): boolean {
  return strength >= 0.25;
}
