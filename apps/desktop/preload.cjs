const { contextBridge, ipcRenderer } = require('electron');
async function invokeAgent(channel, ...args) {
    const value = await ipcRenderer.invoke(channel, ...args);
    if (value && typeof value.__tracegridError === 'string') throw Error(value.__tracegridError);
    return value;
}
contextBridge.exposeInMainWorld('tracegridAgent', {
    connection: () => invokeAgent('agent:connection'),
    configureConnection: body => invokeAgent('agent:configure-connection', body),
    testConnection: body => invokeAgent('agent:test-connection', body),
    modelSettings: () => invokeAgent('agent:model-settings'),
    configureModel: body => invokeAgent('agent:configure-model', body),
    testModel: body => invokeAgent('agent:test-model', body),
    status: () => invokeAgent('agent:status'),
    start: body => invokeAgent('agent:start', body),
    get: id => invokeAgent('agent:get', id),
    list: () => invokeAgent('agent:list'),
    remove: id => invokeAgent('agent:remove', id),
    input: (id, interactionId, answer) => invokeAgent('agent:input', id, interactionId, answer),
    command: (id, action) => invokeAgent('agent:command', id, action),
    chat: (id, question, context) => invokeAgent('agent:chat', id, question, context)
});
contextBridge.exposeInMainWorld('honeyagent', {
    getConfig: () => ipcRenderer.invoke('ai:config'), configure: v => ipcRenderer.invoke('ai:configure', v), clearKey: () => ipcRenderer.invoke('ai:clear'), importEnv: remember => ipcRenderer.invoke('ai:import-env', remember), models: () => ipcRenderer.invoke('ai:models'), chat: v => ipcRenderer.invoke('ai:chat', v), cancel: id => ipcRenderer.invoke('ai:cancel', id),
    onAI: fn => { const listener = (_, v) => fn(v); ipcRenderer.on('ai:event', listener); return () => ipcRenderer.removeListener('ai:event', listener); }
});
