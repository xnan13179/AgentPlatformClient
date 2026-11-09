import { useEffect, useState } from 'react';
import { BrainCircuit } from 'lucide-react';
import { localAgent } from '../../../../platform/agent/local-agent';
import type { ModelSettings as Settings } from '../../../../../../contracts/src/local-agent';

export default function ModelSettings() {
    const [settings, setSettings] = useState<Settings>(), [apiKey, setApiKey] = useState('');
    const [message, setMessage] = useState(''), [busy, setBusy] = useState(false), [clear, setClear] = useState(false);
    const [receipt, setReceipt] = useState('');
    const edit = () => { setReceipt(''); setMessage(''); };
    useEffect(() => { let active = true;
        try { const promise = localAgent().modelSettings?.(); if (!promise) setMessage('请更新客户端与控制中心后配置模型。');
            void promise?.then(value => { if (active) setSettings(value); }).catch(error => { if (active) setMessage(error.message); });
        } catch (error) { setMessage((error as Error).message); }
        return () => { active = false; };
    }, []);
    const draft = () => ({baseUrl: settings!.baseUrl, model: settings!.model, reasoning: settings!.reasoning, apiKey, clearApiKey: clear});
    async function save() {
        if (!settings || (!receipt && !clear)) return;
        setBusy(true); setMessage('');
        try {
            const agent = localAgent();
            if (!agent.configureModel) throw Error('当前环境不支持模型设置');
            setSettings(await agent.configureModel({ ...draft(), validationToken: receipt }));
            setApiKey(''); setClear(false); setReceipt(''); setMessage(clear ? '模型密钥已清除，智能体执行将暂停。' : '已保存验证通过的模型配置。');
            window.dispatchEvent(new Event('tracegrid-settings-changed'));
        } catch (error) { setReceipt(''); setMessage((error as Error).message); }
        finally { setBusy(false); }
    }
    async function test() {
        if (!settings) return;
        setBusy(true); setReceipt(''); setMessage('正在检查当前配置的连接、工具调用与文字答复…');
        try {
            const result = await localAgent().testModel?.(draft());
            if (!result?.ok || !result.validationToken) throw Error('检查未通过，请更新控制中心后重试。');
            setReceipt(result.validationToken); setMessage(result.message);
        } catch (error) { setMessage((error as Error).message); }
        finally { setBusy(false); }
    }
    return <section className="settings-form"><div className="settings-section-title"><BrainCircuit size={16}/>智能体模型 · Responses 接口</div>
        {settings && <><label>接口基础地址<input aria-label="模型接口基础地址" disabled={busy || clear} value={settings.baseUrl} onChange={event => { setSettings({ ...settings, baseUrl: event.target.value }); edit(); }} placeholder="https://your-provider.example/v1"/></label>
        <div className="settings-form-grid"><label>模型名称<input aria-label="模型名称" disabled={busy || clear} value={settings.model} onChange={event => { setSettings({ ...settings, model: event.target.value }); edit(); }}/></label>
        <label>推理强度<select aria-label="模型推理强度" disabled={busy || clear} value={settings.reasoning} onChange={event => { setSettings({ ...settings, reasoning: event.target.value }); edit(); }}>{['none', 'minimal', 'low', 'medium', 'high', 'xhigh'].map(value => <option key={value}>{value}</option>)}</select></label></div>
        <label>API Key<input aria-label="模型 API Key" type="password" autoComplete="off" value={apiKey} disabled={busy || clear} onChange={event => { setApiKey(event.target.value); edit(); }} placeholder={settings.configured ? '已配置 · 留空保持现有密钥' : '填写中转站或兼容接口的密钥'}/></label>
        <label className="settings-clear"><input type="checkbox" checked={clear} disabled={busy} onChange={event => { setClear(event.target.checked); edit(); }}/>清除已保存的模型密钥</label>
        <p>{clear ? '清除密钥会停用模型，无需连接检查。' : '先验证当前配置，再保存生效；修改任一参数后需重新检查。密钥保存在中心，不回传客户端。'}</p>
        <div className="settings-form-actions"><button type="button" disabled={busy || clear} onClick={() => { void test(); }}>检查模型连接</button><button type="button" disabled={busy || (!receipt && !clear)} onClick={() => { void save(); }}>{clear ? '清除模型密钥' : '保存模型设置'}</button></div></>}
        {message && <p role="status">{message}</p>}
    </section>;
}
