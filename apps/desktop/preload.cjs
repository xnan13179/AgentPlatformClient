const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('tracegridAgent', {
    status: () => ipcRenderer.invoke('agent:status'),
    start: body => ipcRenderer.invoke('agent:start', body),
    get: id => ipcRenderer.invoke('agent:get', id),
    list: () => ipcRenderer.invoke('agent:list'),
    command: (id, action) => ipcRenderer.invoke('agent:command', id, action),
    chat: (id, question, context) => ipcRenderer.invoke('agent:chat', id, question, context)
});
contextBridge.exposeInMainWorld('honeyagent', {
    getConfig: () => ipcRenderer.invoke('ai:config'), configure: v => ipcRenderer.invoke('ai:configure', v), clearKey: () => ipcRenderer.invoke('ai:clear'), importEnv: remember => ipcRenderer.invoke('ai:import-env', remember), models: () => ipcRenderer.invoke('ai:models'), chat: v => ipcRenderer.invoke('ai:chat', v), cancel: id => ipcRenderer.invoke('ai:cancel', id),
    onAI: fn => { const listener = (_, v) => fn(v); ipcRenderer.on('ai:event', listener); return () => ipcRenderer.removeListener('ai:event', listener); }
});
