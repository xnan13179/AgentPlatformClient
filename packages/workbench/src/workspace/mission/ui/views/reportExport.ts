import type { Finding } from '../../../../../../contracts/src/mission/assessment';
import type { MissionNode, Session } from '../../model/types';

export type EnrichedFinding = Finding & {
    sessionId: string;
    sessionTitle: string;
    assetName: string;
    assetIp: string;
    nodeId?: string;
};

export type EnrichedAsset = MissionNode & {
    sessionId: string;
    sessionTitle: string;
    findingCount: number;
    highCount: number;
};

export function collectSessionAssets(session: Session): EnrichedAsset[] {
    const byId = new Map<string, MissionNode>();
    const ops = session.operations.slice(0, session.completed);
    for (const op of ops) {
        if (op.change.node) byId.set(op.change.node.id, op.change.node);
        if (op.change.patch) {
            const prev = byId.get(op.change.patch.id);
            if (prev) byId.set(prev.id, { ...prev, ...op.change.patch });
        }
    }
    const findingsByNode = new Map<string, Finding[]>();
    for (const op of ops) {
        if (!op.nodeId || !op.assessment?.findings?.length) continue;
        const list = findingsByNode.get(op.nodeId) || [];
        for (const f of op.assessment.findings) {
            if (!list.some(x => x.id === f.id)) list.push(f);
        }
        findingsByNode.set(op.nodeId, list);
    }
    return [...byId.values()]
        .filter(node => node.id !== 'agent-observer')
        .map(node => {
            const list = findingsByNode.get(node.id) || [];
            return {
                ...node,
                sessionId: session.id,
                sessionTitle: session.title,
                findingCount: list.length,
                highCount: list.filter(f => f.severity === 'high' || f.severity === 'critical').length,
            };
        });
}

export function collectSessionFindings(session: Session): EnrichedFinding[] {
    const assets = new Map(collectSessionAssets(session).map(a => [a.id, a]));
    const seen = new Set<string>();
    const result: EnrichedFinding[] = [];
    for (const op of session.operations.slice(0, session.completed)) {
        if (!op.assessment?.findings?.length) continue;
        const asset = op.nodeId ? assets.get(op.nodeId) : undefined;
        for (const finding of op.assessment.findings) {
            const key = `${session.id}:${op.nodeId || ''}:${finding.id}`;
            if (seen.has(key)) continue;
            seen.add(key);
            result.push({
                ...finding,
                sessionId: session.id,
                sessionTitle: session.title,
                nodeId: op.nodeId,
                assetName: asset?.name || op.assessment.asset || session.scope,
                assetIp: asset?.ip || session.scope,
            });
        }
    }
    const rank: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3, unknown: 4 };
    return result.sort((a, b) => (rank[a.severity] ?? 9) - (rank[b.severity] ?? 9));
}

function triggerDownload(filename: string, content: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

function escapeHtml(text: string) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function exportAssetsCsv(assets: EnrichedAsset[], filename = 'tracegrid-assets.csv') {
    const header = ['任务名称', '资产名称', 'IP地址', '资产类型', '观测状态', '开放服务', '问题数', '高危数'];
    const rows = assets.map(a => [
        a.sessionTitle, a.name, a.ip, a.type,
        a.observationState === 'candidate' ? '候选线索' : '已响应',
        (a.services || []).join(' | '),
        String(a.findingCount), String(a.highCount),
    ].map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(','));
    triggerDownload(filename, '\uFEFF' + [header.join(','), ...rows].join('\n'), 'text/csv;charset=utf-8');
}

export function exportJsonReport(title: string, assets: EnrichedAsset[], findings: EnrichedFinding[]) {
    const payload = {
        generatedAt: new Date().toISOString(),
        generator: 'TraceGrid Security Assessment Platform',
        title,
        summary: {
            assets: assets.length,
            findings: findings.length,
            critical: findings.filter(f => f.severity === 'critical').length,
            high: findings.filter(f => f.severity === 'high').length,
            medium: findings.filter(f => f.severity === 'medium').length,
            low: findings.filter(f => f.severity === 'low').length,
        },
        assets,
        findings,
    };
    triggerDownload('tracegrid-report.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
}

export function exportMarkdownReport(title: string, assets: EnrichedAsset[], findings: EnrichedFinding[]) {
    const lines = [
        `# TraceGrid 安全评估报告 · ${title}`,
        '',
        `- 生成时间：${new Date().toLocaleString()}`,
        `- 覆盖资产数：${assets.length}`,
        `- 发现问题总数：${findings.length}（严重 ${findings.filter(f => f.severity === 'critical').length} / 高危 ${findings.filter(f => f.severity === 'high').length} / 中危 ${findings.filter(f => f.severity === 'medium').length} / 低危 ${findings.filter(f => f.severity === 'low').length}）`,
        '',
        '## 一、问题清单与处置建议',
        '',
    ];
    if (!findings.length) {
        lines.push('当前范围内暂无命中的风险问题。');
    } else {
        findings.forEach((f, idx) => {
            lines.push(`### ${idx + 1}. [${f.severity.toUpperCase()}] ${f.title}`);
            lines.push(`- 资产与端口：\`${f.assetIp}${f.port ? ':' + f.port : ''}\`（${f.assetName}）`);
            lines.push(`- 类别 / 检测器：${f.category || '配置核查'} / \`${f.detector || 'native'}\``);
            lines.push(`- 问题描述：${f.description}`);
            if (f.impact) lines.push(`- 潜在影响：${f.impact}`);
            lines.push(`- 修复建议：${f.recommendation}`);
            lines.push('');
        });
    }
    lines.push('## 二、发现资产清单', '', '| 资产名称 | IP | 类型 | 开放服务 | 问题数 |', '| --- | --- | --- | --- | --- |');
    for (const a of assets) {
        lines.push(`| ${a.name} | \`${a.ip}\` | ${a.type} | ${(a.services || []).slice(0, 6).join(', ') || '—'} | ${a.findingCount} |`);
    }
    triggerDownload('tracegrid-report.md', lines.join('\n'), 'text/markdown;charset=utf-8');
}

export function exportHtmlReport(title: string, assets: EnrichedAsset[], findings: EnrichedFinding[]) {
    const sevBadge = (s: string) => ({
        critical: '#b91c1c', high: '#dc2626', medium: '#d97706', low: '#2563eb',
    }[s] || '#64748b');
    const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>TraceGrid 安全评估报告 · ${escapeHtml(title)}</title>
<style>body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;margin:32px auto;max-width:1040px;color:#1e293b;line-height:1.6;padding:0 20px}
h1{font-size:24px;margin:0 0 6px}small{color:#64748b}.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:20px 0}
.kpi{border:1px solid #e2e8f0;border-radius:12px;padding:14px;background:#f8fafc}.kpi strong{font-size:24px;display:block}
.card{border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;margin:10px 0;background:#fff}
.badge{display:inline-block;padding:2px 8px;border-radius:99px;color:#fff;font-size:11px;font-weight:700;margin-right:8px}
table{width:100%;border-collapse:collapse;margin-top:12px;font-size:13px}th,td{border:1px solid #e2e8f0;padding:8px 10px;text-align:left}th{background:#f1f5f9}</style></head>
<body><h1>TraceGrid 安全评估报告 · ${escapeHtml(title)}</h1><small>生成时间：${escapeHtml(new Date().toLocaleString())} · 仅基于授权只读探测证据</small>
<div class="kpis"><div class="kpi"><strong>${assets.length}</strong><span>覆盖资产</span></div>
<div class="kpi"><strong>${findings.length}</strong><span>发现问题</span></div>
<div class="kpi"><strong style="color:#dc2626">${findings.filter(f => f.severity === 'high' || f.severity === 'critical').length}</strong><span>严重/高危</span></div>
<div class="kpi"><strong style="color:#d97706">${findings.filter(f => f.severity === 'medium').length}</strong><span>中危问题</span></div></div>
<h2>一、风险与配置问题清单</h2>
${findings.length ? findings.map(f => `<div class="card"><div><span class="badge" style="background:${sevBadge(f.severity)}">${escapeHtml(f.severity.toUpperCase())}</span><strong>${escapeHtml(f.title)}</strong></div>
<p><small>目标：${escapeHtml(f.assetIp)}${f.port ? ':' + f.port : ''} · 检测器：${escapeHtml(f.detector || 'native')} · 类别：${escapeHtml(f.category || '配置核查')}</small></p>
<p>${escapeHtml(f.description)}</p><p><strong>修复建议：</strong>${escapeHtml(f.recommendation)}</p></div>`).join('') : '<p>当前范围内未发现命中问题。</p>'}
<h2>二、资产清单</h2><table><thead><tr><th>资产名称</th><th>IP</th><th>类型</th><th>开放服务</th><th>问题数</th></tr></thead><tbody>
${assets.map(a => `<tr><td>${escapeHtml(a.name)}</td><td><code>${escapeHtml(a.ip)}</code></td><td>${escapeHtml(a.type)}</td><td>${escapeHtml((a.services || []).slice(0, 8).join(', ') || '—')}</td><td>${a.findingCount}</td></tr>`).join('')}
</tbody></table></body></html>`;
    triggerDownload('tracegrid-report.html', html, 'text/html;charset=utf-8');
}
