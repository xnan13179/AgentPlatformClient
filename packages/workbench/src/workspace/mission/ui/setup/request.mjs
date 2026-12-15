export function primaryInterface(network) {
    return network?.interfaces?.find(item => item.defaultRoute) || network?.interfaces?.[0];
}

// The center owns port/protocol defaults and tool planning. The form sends intent only.
export function setupOptions(mode, agentIds, target, selectedTools) {
    return { mode: mode === 'external' ? 'network' : mode, agentIds, approved: mode === 'network' || mode === 'external', analyze: true,
        useAgentNetwork: mode === 'network' && target === 'network',
        useAgentAddress: mode === 'network' && target === 'ip', extended: mode === 'local',
        ...(mode === 'external' ? { external: true } : {}),
        ...(Array.isArray(selectedTools) && selectedTools.length ? { selectedTools } : {}) };
}
