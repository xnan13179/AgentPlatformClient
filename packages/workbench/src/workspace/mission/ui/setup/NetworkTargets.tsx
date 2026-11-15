import type { LocalAgentStatus } from '../../../../../../contracts/src/local-agent';
import { primaryInterface } from './request.mjs';
export default function NetworkTargets({ network, scope, onSelect, local = false }: {
    network?: LocalAgentStatus['network']; scope: string; onSelect: (scope: string) => void; local?: boolean;
}) {
    const primary = primaryInterface(network);
    return <div className="setup-network-targets" aria-label="Agent 默认网络">
        <button type="button" disabled={!primary || local} aria-label={'检查单个IP ' + (primary?.ip || '')} aria-pressed={!local && scope === primary?.ip} onClick={() => primary && onSelect(primary.ip)}><small>默认 IP</small><strong>{primary?.ip || '等待上报'}</strong></button>
        <button type="button" disabled={!primary?.scanAllowed || local} aria-label={'扫描网段 ' + (primary?.cidr || '')} aria-pressed={!local && scope === primary?.cidr} onClick={() => primary && onSelect(primary.cidr)}><small>默认网段</small><strong>{primary?.cidr || '等待上报'}</strong></button>
    </div>;
}
