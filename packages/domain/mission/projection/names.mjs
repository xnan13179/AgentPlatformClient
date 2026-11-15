// Keep task labels stable when a collector later moves to a different Wi-Fi.
export function agentTaskTitle(run) {
    const request = run.request || {};
    const local = ['local', 'diagnostic', 'chat'].includes(request.mode);
    const scope = local ? run.agentAddress || run.agentNetwork || (/^[\d./]+$/.test(run.siteName || '') ? run.siteName : '') || request.scope : request.scope;
    const label = ({ local: '主机体检', diagnostic: '系统诊断', chat: '智能体对话', network: '资源发现与体检', tcp: '端口检查' })[request.mode] || '采集任务';
    return (scope || '等待网络上报') + ' · ' + label;
}
