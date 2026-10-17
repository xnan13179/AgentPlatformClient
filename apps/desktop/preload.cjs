const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('honeyagent', {
    getConfig: () => ipcRenderer.invoke('ai:config'), configure: v => ipcRenderer.invoke('ai:configure', v), clearKey: () => ipcRenderer.invoke('ai:clear'), importEnv: remember => ipcRenderer.invoke('ai:import-env', remember), models: () => ipcRenderer.invoke('ai:models'), chat: v => ipcRenderer.invoke('ai:chat', v), cancel: id => ipcRenderer.invoke('ai:cancel', id),
    onAI: fn => { const listener = (_, v) => fn(v); ipcRenderer.on('ai:event', listener); return () => ipcRenderer.removeListener('ai:event', listener); }
});
