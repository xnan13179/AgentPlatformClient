import type { LocalAgentStatus } from '../../../../../../contracts/src/local-agent';

export default function NetworkTargets({ network, scope, onSelect }: {
    network?: LocalAgentStatus['network']; scope: string; onSelect: (scope: string) => void;
}) {
    const single = !scope.includes('/') || scope.endsWith('/32');
    const prefix = Number(scope.split('/')[1]);
    const addresses = Number.isInteger(prefix) && prefix >= 0 && prefix <= 32 ? 2 ** (32 - prefix) : 0;
    const own = network?.interfaces.find(item => item.ip === scope || item.ip + '/32' === scope);
    return <div className="setup-network-targets">
        <span>Agent 所在网络 · 默认检查整个所选网段</span>
        {network?.interfaces.length ? network.interfaces.map(item => <div key={item.name + item.ip}>
            <small>{item.name}{item.defaultRoute ? ' · 默认路由' : ''} · {item.ip}/{item.prefix}</small>
            <button type="button" aria-label={'检查单个IP ' + item.ip} aria-pressed={scope === item.ip} onClick={() => onSelect(item.ip)}>仅此 IP</button>
            <button type="button" aria-label={'扫描网段 ' + item.cidr} aria-pressed={scope === item.cidr} disabled={!item.scanAllowed}
                title={item.scanAllowed ? '分批检查 ' + item.addresses.toLocaleString() + ' 个地址' : '超出当前 Agent 支持的范围，请拆分或升级 Agent'}
                onClick={() => onSelect(item.cidr)}>{item.cidr}</button>
        </div>) : <small>{network?.reason || '未读取到网卡，可手动输入内网 IP/CIDR'}</small>}
        {scope && <p className="setup-scope-summary" role="status">{single ? <>
            当前只检查 <strong>{scope}</strong> 这一个 IP，不扫描整个内网。
            {own && <button type="button" disabled={!own.scanAllowed} onClick={() => onSelect(own.cidr)}>改扫所在网段</button>}
        </> : <>检查网段 <strong>{scope}</strong>{addresses > 0 && <> · {addresses.toLocaleString()} 个地址</>}；分批执行并显示进度。{addresses > (network?.maxAddresses || 16384) && ' 范围过大，请拆分任务。'}</>}</p>}
    </div>;
}
