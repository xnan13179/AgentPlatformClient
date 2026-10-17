export const stages = [
    { id: 'topology', label: '拓扑构建' },
    { id: 'health', label: '体检分析' }, { id: 'deployment', label: '蜜点部署' },
    { id: 'trace', label: '攻击溯源与归因' },
];
export const stageId = id => id === 'discovery' ? 'topology' : id;
