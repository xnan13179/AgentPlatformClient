import { useEffect, useState } from 'react';
import { PlugZap } from 'lucide-react';
import { localAgent } from '../../../../platform/agent/local-agent';

export default function ConnectionSettings({ onSaved }: { onSaved: () => void }) {
    const [url, setUrl] = useState('http://127.0.0.1:8766'), [token, setToken] = useState('');
    const [configured, setConfigured] = useState(false), [busy, setBusy] = useState(false), [message, setMessage] = useState('');
    const [verified, setVerified] = useState(false);
    useEffect(() => { let active = true; try { void localAgent().connection?.().then(value => { if (active) { setUrl(value.url); setConfigured(value.configured); } }).catch(error => { if (active) setMessage(error.message); }); } catch (error) { setMessage((error as Error).message); } return () => { active = false; }; }, []);
    const edit = () => { setVerified(false); setMessage(''); };
    async function test() {
        setBusy(true); setVerified(false); setMessage('正在检查当前填写的连接…');
        try {
            const result = await localAgent().testConnection?.({url: url.trim(), token});
            if (!result?.ok) throw Error('请更新客户端后检查连接');
            setVerified(true); setMessage(result.message);
        } catch (error) { setMessage((error as Error).message); }
        finally { setBusy(false); }
    }
    async function save() {
        if (!verified) return;
        setBusy(true);
        try {
            const agent = localAgent();
            if (!agent.configureConnection) throw Error('当前客户端不支持连接设置，请更新桌面应用');
            await agent.configureConnection({ url: url.trim(), token });
            setToken(''); setConfigured(true); setVerified(false);
            setMessage('已保存验证通过的控制中心连接。'); onSaved();
            window.dispatchEvent(new Event('tracegrid-settings-changed'));
        } catch (error) { setVerified(false); setMessage((error as Error).message); }
        finally { setBusy(false); }
    }
    return <section className="settings-form"><div className="settings-section-title"><PlugZap size={16}/>控制中心</div>
        <label>服务地址<input aria-label="控制中心服务地址" disabled={busy} value={url} onChange={event => {setUrl(event.target.value); edit();}} placeholder="https://center.example.com"/></label>
        <label>访问令牌<input aria-label="控制中心访问令牌" disabled={busy} type="password" autoComplete="off" value={token} onChange={event => {setToken(event.target.value); edit();}} placeholder={configured ? '已保存 · 留空保持现有令牌' : '填写中心初始化生成的客户端令牌'}/></label>
        <p>先检查连接，成功后再保存。远程使用 HTTPS，令牌由系统凭据存储加密保存。</p>
        <div className="settings-form-actions"><button type="button" disabled={busy} onClick={() => { void test(); }}>{busy ? '处理中…' : '检查控制中心连接'}</button><button type="button" disabled={busy || !verified} onClick={() => { void save(); }}>保存控制中心设置</button></div>
        {message && <p role="status">{message}</p>}
    </section>;
}
