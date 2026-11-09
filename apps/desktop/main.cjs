const { app, BrowserWindow, ipcMain, Menu, dialog, safeStorage } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createCredentials } = require('./services/credentials.cjs');
const { registerAIHandlers } = require('./ipc/ai-handlers.cjs');
const { createMainWindow } = require('./window/main-window.cjs');
const { createLocalAgent } = require('./services/local-agent.cjs');
const { createCenterProfile } = require('./services/center-profile.cjs');
const { registerAgentHandlers } = require('./ipc/agent-handlers.cjs');
const distPath = path.join(__dirname, '../../dist/index.html');
const entry = pathToFileURL(distPath).href;
const requests = new Map();
let win, credentials;
registerAIHandlers({ ipcMain, dialog, getWindow: () => win, getCredentials: () => credentials, entry, requests });
app.whenReady().then(async () => {
    registerAgentHandlers({ ipcMain, getWindow: () => win, entry, agent: createLocalAgent({ profileStore: createCenterProfile({ directory: app.getPath('userData'), safeStorage }) }) });
    credentials = createCredentials({ directory: app.getPath('userData'), safeStorage });
    await credentials.load();
    Menu.setApplicationMenu(null);
    win = createMainWindow({ BrowserWindow, dialog, preload: path.join(__dirname, 'preload.cjs'), distPath, entry });
    win.on('closed', () => { for (const request of requests.values())
        request.abort(); win = null; });
});
app.on('window-all-closed', () => app.quit());
