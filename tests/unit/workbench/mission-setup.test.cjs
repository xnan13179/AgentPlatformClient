const test = require('node:test');
const assert = require('node:assert/strict');

test('new tasks use the reported default interface and leave tool strategies to the center', async () => {
    const { primaryInterface, setupOptions } = await import('../../../packages/workbench/src/workspace/mission/ui/setup/request.mjs');
    const vm = { ip: '192.168.20.1', cidr: '192.168.20.0/24' };
    const wlan = { ip: '10.2.0.4', cidr: '10.2.0.0/24', defaultRoute: true };
    assert.equal(primaryInterface({ interfaces: [vm, wlan] }), wlan);
    assert.equal(primaryInterface(undefined), undefined);
    const network = setupOptions('network', ['a', 'b'], 'network');
    assert.equal(network.useAgentNetwork, true);
    assert.equal(network.useAgentAddress, false);
    assert.equal(network.approved, true);
    assert.equal(network.ports, undefined);
    assert.equal(network.udpPorts, undefined);
    assert.equal(network.reverseDns, undefined);
    const host = setupOptions('network', ['a', 'b'], 'ip');
    assert.equal(host.useAgentAddress, true);
    assert.equal(host.useAgentNetwork, false);
    assert.equal(setupOptions('local', ['a'], 'network').approved, false);
});
