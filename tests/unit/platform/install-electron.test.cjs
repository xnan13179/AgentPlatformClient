const test = require('node:test');
const assert = require('node:assert/strict');
const {installElectron} = require('../../../scripts/install-electron.cjs');

test('CI download flag suppresses only the Electron binary installer', () => {
  assert.equal(installElectron({env: {ELECTRON_SKIP_BINARY_DOWNLOAD: '1'}, run() {
    assert.fail('CI must not download a desktop binary');
  }}), 0);
});

test('desktop installs run normally and preserve installer failures', () => {
  for (const env of [{}, {ELECTRON_SKIP_BINARY_DOWNLOAD: '0'}]) {
    assert.equal(installElectron({env, run(command, args, options) {
      assert.equal(command, process.execPath);
      assert.equal(args[0], require.resolve('electron/install.js'));
      assert.equal(options.env, env);
      return {status: 17};
    }}), 17);
  }
  assert.throws(() => installElectron({env: {}, run: () => ({error: Error('spawn failed')})}), /spawn failed/);
  assert.equal(installElectron({env: {}, run: () => ({status: null, signal: 'SIGTERM'})}), 1);
});
