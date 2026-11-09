const test = require('node:test');
const assert = require('node:assert/strict');

test('graph keeps silent, limited and unreviewed clues in separate groups in 2D/3D shared projection', async () => {
    const { graphView } = await import('../../../packages/workbench/src/workspace/mission/model/graph/view.mjs');
    const nodes = Array.from({ length: 40 }, (_, id) => ({
        id: String(id), ip: `10.0.0.${id + 1}`, type: '主机', observationState: 'candidate', discoveryMethods: ['neighbor_inventory'],
        ...(id < 30 ? { verification: { state: id < 20 ? 'no_response' : 'limited' } } : {})
    }));
    const saved = JSON.stringify(nodes);
    const grouped = graphView(nodes, []);
    assert.equal(grouped.grouped, true);
    assert.deepEqual(grouped.nodes.map(node => [node.ip, node.groupSize]).sort(), [
        ['探测受限', 10], ['已探测，未收到响应', 20], ['尚无补充探测记录', 10]
    ].sort());
    assert.ok(grouped.nodes.every(node => node.name === '缓存地址记录'));
    const silent = grouped.nodes.find(node => node.ip === '已探测，未收到响应');
    const expanded = graphView(nodes, [], { group: silent.group });
    assert.equal(expanded.pages, 2);
    assert.equal(expanded.nodes.length, 16);
    assert.ok(expanded.nodes.every(node => node.verification.state === 'no_response'));
    assert.equal(JSON.stringify(nodes), saved);
});

test('summary states completed reviews without claiming that silent devices are online', async () => {
    const { missionSummary } = await import('../../../packages/domain/mission/projection/conversation.mjs');
    const operations = ['no_response', 'limited', undefined].map((state, id) => ({ change: { node: {
        id: String(id), ip: `10.0.0.${id + 1}`, type: '主机', observationState: 'candidate',
        ...(state ? { verification: { state } } : {})
    } } }));
    const summary = missionSummary(operations, operations.length);
    assert.match(summary, /0 个观测资源、3 条未证实在线的地址记录/);
    assert.match(summary, /1 条复核无响应、1 条复核受限、1 条缺少复核记录/);
});
