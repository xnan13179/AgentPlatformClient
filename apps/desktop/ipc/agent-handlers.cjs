function registerAgentHandlers({ ipcMain, getWindow, entry, agent }) {
    function trusted(event) {
        const win = getWindow();
        if (!win || event.sender !== win.webContents || event.senderFrame !== win.webContents.mainFrame ||
            event.senderFrame.url.split('#')[0] !== entry) throw Error('来源未授权。');
    }
    const handlers = {
        'agent:status': () => agent.status(),
        'agent:start': body => agent.start(body),
        'agent:get': id => agent.get(id),
        'agent:list': () => agent.list(),
        'agent:command': (id, action) => agent.command(id, action),
        'agent:chat': (id, question, context) => agent.chat(id, question, context)
    };
    for (const [channel, fn] of Object.entries(handlers))
        ipcMain.handle(channel, (event, ...args) => { trusted(event); return fn(...args); });
}
module.exports = { registerAgentHandlers };
