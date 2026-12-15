function registerAgentHandlers({ ipcMain, getWindow, entry, agent }) {
    function trusted(event) {
        const win = getWindow();
        if (!win || event.sender !== win.webContents || event.senderFrame !== win.webContents.mainFrame ||
            event.senderFrame.url.split('#')[0] !== entry) throw Error('来源未授权。');
    }
    const handlers = {
        'agent:connection': () => agent.connection(),
        'agent:configure-connection': body => agent.configureConnection(body),
        'agent:test-connection': body => agent.testConnection(body),
        'agent:model-settings': () => agent.modelSettings(),
        'agent:configure-model': body => agent.configureModel(body),
        'agent:test-model': body => agent.testModel(body),
        'agent:status': () => agent.status(),
        'agent:start': body => agent.start(body),
        'agent:get': id => agent.get(id),
        'agent:list': () => agent.list(),
        'agent:remove': id => agent.remove(id),
        'agent:input': (id, interactionId, answer) => agent.input(id, interactionId, answer),
        'agent:command': (id, action) => agent.command(id, action),
        'agent:chat': (id, question, context) => agent.chat(id, question, context)
    };
    for (const [channel, fn] of Object.entries(handlers))
        ipcMain.handle(channel, (event, ...args) => {
            trusted(event);
            return Promise.resolve().then(() => fn(...args)).catch(error => ({__tracegridError: error.message || '请求未完成，请稍后重试。'}));
        });
}
module.exports = { registerAgentHandlers };
