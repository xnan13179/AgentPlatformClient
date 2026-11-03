import { createApplicationInvestigation } from './fixtures/application.mjs';
import { createLateralInvestigation } from './fixtures/lateral.mjs';
import { createSupplyChainInvestigation } from './fixtures/supply-chain.mjs';
export function createInvestigation(target, nodes = [target]) {
    const primary = createApplicationInvestigation(target, nodes);
    const incidents = [primary, createLateralInvestigation(nodes), createSupplyChainInvestigation(nodes)].filter(Boolean);
    return incidents.length === 1 ? primary : { ...primary, incidents, summary: `已关联 ${incidents.length} 条独立攻击链、${incidents.reduce((n, item) => n + item.chain.length, 0)} 个候选事件。组织身份和家族仍待复核。` };
}
