import type { Investigation, AttackBehavior } from './types';
export { investigationCases } from './graph/investigations.mjs';
export function behaviorChain(value: Investigation): AttackBehavior[] {
    return value.behaviors ?? value.chain.map((e, i) => ({ id: 'legacy-' + e.id, title: e.behavior ?? e.title, sequence: i + 1, eventIds: [e.id], description: e.action ?? e.detail }));
}
