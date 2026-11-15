const test = require('node:test');
const assert = require('node:assert/strict');

test('responding resources, unconfirmed names and collection viewpoint are counted separately', async () => {
    const { resourceCounts, resourceCountLabel } = await import('../../../packages/workbench/src/workspace/mission/model/graph/counts.mjs');
    const nodes = [
        ...Array.from({ length: 65 }, (_, id) => ({ id: String(id), type: '主机', ip: `10.0.0.${id + 1}`, observationState: 'responded' })),
        ...Array.from({ length: 15 }, (_, id) => ({ id: 'name-' + id, type: '主机', observationState: 'candidate' })),
        { id: 'office/lan:agent-observer:a', type: '采集器', ip: 'Agent' }
    ];
    assert.deepEqual(resourceCounts(nodes), { responded: 65, candidates: 15, observers: 1, observed: 0 });
    assert.match(resourceCountLabel(nodes), /65.*15/);
    assert.doesNotMatch(resourceCountLabel(nodes), /81/);
    assert.equal(resourceCounts([{ id: 'legacy', type: '主机' }]).responded, 0, 'legacy assets without live evidence are observations only');
});
