import { Check, FileKey, KeyRound, Network, Route, Terminal } from "lucide-react";
import { useState } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { HoneypointCatalogItem, HoneypointKind } from "../../../../../contracts/src/network";
import { catalogKinds, kindLabel, validateCatalogItem } from "../model/catalog";

const icons = { file: FileKey, account: KeyRound, parasitic: Network, path: Route, command: Terminal };
type Props = { items: HoneypointCatalogItem[]; setItems: Dispatch<SetStateAction<HoneypointCatalogItem[]>>; notify: (message: string) => void };

export default function HoneypointWarehouse({ items, setItems, notify }: Props) {
  const [kind, setKind] = useState<HoneypointKind>("file");
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [config, setConfig] = useState<Record<string, string>>({});
  const definition = catalogKinds.find((entry) => entry.id === kind)!;
  function selectKind(next: HoneypointKind) {
    setKind(next); setEditing(null); setName(""); setConfig({});
  }
  function edit(item: HoneypointCatalogItem) {
    setKind(item.kind); setEditing(item.id); setName(item.name); setConfig({ ...item.config });
  }
  function save() {
    const error = validateCatalogItem(kind, name, config);
    if (error) { notify(error); return; }
    const now = new Date().toISOString();
    setItems((all) => editing
      ? all.map((item) => item.id === editing ? { ...item, kind, name: name.trim(), config: { ...config }, updatedAt: now } : item)
      : [{ id: crypto.randomUUID(), kind, name: name.trim(), config: { ...config }, enabled: true, createdAt: now, updatedAt: now }, ...all]);
    setEditing(null); setName(""); setConfig({}); notify("蜜点配置已保存在全局仓库。");
  }
  return <div className="honeypoint-warehouse">
    <div className="warehouse-intro"><span className="eyebrow">GLOBAL HONEYPOINT CATALOG</span><h2>蜜点仓库</h2><p>配置在所有任务间共用。当前仅保存配置元信息；生成文件、接入日志与真实部署需要后端服务。</p></div>
    <div className="warehouse-kinds" role="tablist" aria-label="蜜点类型">{catalogKinds.map((entry) => {
      const Icon = icons[entry.id];
      return <button key={entry.id} role="tab" aria-selected={kind === entry.id} className={kind === entry.id ? "active" : ""} onClick={() => selectKind(entry.id)}><Icon size={18} /><strong>{entry.label}</strong><small>{entry.description}</small></button>;
    })}</div>
    <div className="warehouse-grid">
      <section className="warehouse-card"><div className="section-title"><h3>{editing ? "编辑" : "新建"}{definition.label}</h3><small>全局配置 · 不关联当前任务</small></div>
        <label>配置名称<input value={name} onChange={(event) => setName(event.target.value)} placeholder={`${definition.label}名称`} /></label>
        {definition.fields.map((field) => <label key={field.key}>{field.label}{field.type === "select" ? <select value={config[field.key] ?? ""} onChange={(event) => setConfig((current) => ({ ...current, [field.key]: event.target.value }))}><option value="">请选择</option>{field.options?.map((option) => <option key={option}>{option}</option>)}</select> : <input type={field.type ?? "text"} value={config[field.key] ?? ""} placeholder={field.placeholder} onChange={(event) => setConfig((current) => ({ ...current, [field.key]: event.target.value }))} />}{field.hint && <small>{field.hint}</small>}</label>)}
        {kind === "account" && <p className="warehouse-hint">账号密码由后端安全保管，此处不保存密码。</p>}
        <div className="warehouse-actions"><button className="primary" onClick={save}><Check size={15} />保存配置</button>{editing && <button onClick={() => selectKind(kind)}>取消编辑</button>}</div>
      </section>
      <section className="warehouse-card"><div className="section-title"><h3>已保存配置 <span>{items.length}</span></h3><small>所有任务可用</small></div>
        {items.length ? <div className="warehouse-list">{items.map((item) => <article key={item.id} className={!item.enabled ? "disabled" : ""}><div><strong>{item.name}</strong><small>{kindLabel(item.kind)} · {item.enabled ? "可用" : "已停用"}</small></div><button onClick={() => edit(item)}>编辑</button><button onClick={() => setItems((all) => all.map((entry) => entry.id === item.id ? { ...entry, enabled: !entry.enabled, updatedAt: new Date().toISOString() } : entry))}>{item.enabled ? "停用" : "启用"}</button></article>)}</div> : <p className="warehouse-empty">暂无配置。选择左侧类型，填写后保存。</p>}
      </section>
    </div>
  </div>;
}
