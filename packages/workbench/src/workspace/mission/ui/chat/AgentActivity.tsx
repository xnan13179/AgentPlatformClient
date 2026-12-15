import { Activity, CircleHelp, CirclePause, Check, TriangleAlert, Cpu } from 'lucide-react';
import type { Session } from '../../model/types';

const TOOL_LABELS: Record<string, string> = {
    fast_port_discovery: '并发端口存活探测',
    service_fingerprint: '深度服务与组件指纹识别',
    js_audit: '前端 JS 敏感与接口审计',
    service_auth_audit: '16 协议认证姿态审计',
    app_exposure_audit: '应用控制台暴露核查',
    web_posture_audit: 'Web 安全姿态检查',
    passive_subdomain_discovery: '14 源被动子域名发现',
    web_audit: 'Web 安全体检',
    service_audit: '中间件访问控制',
    nuclei_checks: 'Nuclei 专项核查',
};

export default function AgentActivity({ remote }: { remote: NonNullable<Session['remote']> }) {
    const waiting = remote.status === 'paused' && remote.interaction && !remote.interaction.answer;
    const retrying = remote.status === 'running' && remote.agentState?.phase === 'retrying_model';
    const progress = remote.progress;
    const state = remote.agentState;
    const title = waiting ? '等待你补充信息' : remote.status === 'paused' ? '执行已暂停'
        : retrying ? '模型连接重试中'
        : remote.status === 'running' ? remote.phase === 'queued' ? '等待采集 Agent'
            : remote.phase === 'analysis' ? '正在整理分析'
            : remote.phase === 'planning' || state?.phase === 'observing' ? '智能体自主决策中'
            : '正在执行原子工具'
        : remote.status === 'completed' ? '本轮检查已完成' : remote.status === 'partial' ? '本轮检查部分完成'
        : remote.status === 'cancelled' ? '任务已取消' : '执行失败';
    const Icon = waiting ? CircleHelp : remote.status === 'paused' ? CirclePause
        : remote.status === 'failed' ? TriangleAlert : remote.status === 'completed' ? Check : Activity;
    const toolLabel = state?.lastTool ? (TOOL_LABELS[state.lastTool] || state.lastTool) : '';
    const detail = remote.error || (remote.phase === 'queued' ? remote.waitingReason : '') || (waiting ? remote.interaction?.question
        : retrying ? state?.lastError?.message
        : remote.status === 'running' ? remote.phase === 'collecting' && progress
            ? progress.label + (progress.total > 0 ? ` · ${progress.completed}/${progress.total}` : '')
            : state?.currentGoal || state?.lastAction : '');
    return <div className={'agent-activity ' + remote.status} aria-label="智能体实时状态" role="status" aria-live="polite">
        <div className="agent-activity-head"><Icon size={14}/><strong>{title}</strong>
            {state?.executionMode === 'manual' ? <span className="agent-mode-chip manual">自选执行</span> : state?.autonomousMode && <span className="agent-mode-chip"><Cpu size={11}/>自主决策</span>}
            {typeof state?.actionCount === 'number' && state.actionCount > 0 && <span className="agent-step-chip">已执行 {state.actionCount} 步</span>}
            {retrying && state?.retryAttempt !== undefined && <span>{state.retryAttempt}/{state.retryLimit}</span>}
        </div>
        {detail && <p>{detail}{toolLabel && !detail.includes(toolLabel) ? ` · ${toolLabel}` : ''}</p>}
    </div>;
}
