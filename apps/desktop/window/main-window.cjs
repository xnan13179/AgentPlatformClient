function createMainWindow({ BrowserWindow, dialog, preload, distPath, entry }) {
    const win = new BrowserWindow({ width: 1500, height: 960, minWidth: 1000, minHeight: 680, backgroundColor: '#f3f5fb', title: 'TraceGrid', webPreferences: { preload: preload, contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true } });
    win.webContents.on('render-process-gone', async (_, details) => { if (!win || win.isDestroyed() || details.reason === 'clean-exit')
        return; const target = win; const answer = await dialog.showMessageBox(target, { type: 'error', title: 'TraceGrid 界面已停止', message: '界面进程意外停止，已保存的任务记录仍保留。', detail: '退出原因：' + details.reason + '。重新加载后可选择 2D 视图。', buttons: ['重新加载', '关闭客户端'], defaultId: 0, cancelId: 1 }); if (target.isDestroyed())
        return; if (answer.response === 0)
        target.reload();
    else
        target.close(); });
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', (e, url) => { if (url.split('#')[0] !== entry)
        e.preventDefault(); });
    win.webContents.session.setPermissionRequestHandler((_, __, cb) => cb(false));
    win.loadFile(distPath);
    return win;
}
module.exports = { createMainWindow };
