const {spawnSync} = require('node:child_process');

function installElectron({env = process.env, run = spawnSync} = {}) {
  // CI builds the renderer and tests the bridge without launching Electron.
  // Electron 44's install.js does not read this environment variable itself.
  if (env.ELECTRON_SKIP_BINARY_DOWNLOAD === '1') {
    console.log('Electron binary download disabled by ELECTRON_SKIP_BINARY_DOWNLOAD=1');
    return 0;
  }
  const result = run(process.execPath, [require.resolve('electron/install.js')], {
    stdio: 'inherit',
    env,
  });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

module.exports = {installElectron};
if (require.main === module) process.exitCode = installElectron();
