// Explicit maintenance command, never imported by normal startup. Preserves credential files.
const { app, session } = require('electron');
const path = require('node:path');
if (!process.argv.includes('--confirm')) {
    console.error('This removes this client’s saved tasks and browser data. Pass --confirm to proceed.');
    app.exit(1);
} else {
    app.setPath('userData', path.join(app.getPath('appData'), 'honeyagent'));
    app.whenReady().then(async () => {
        await session.defaultSession.clearStorageData();
        await session.defaultSession.clearCache();
        await session.defaultSession.flushStorageData();
        console.log('Client task/browser data cleared. Private credential files preserved.');
        app.exit(0);
    }).catch(error => { console.error(error.name); app.exit(1); });
}
