import { Box, FileKey, KeyRound, Network, Route, Terminal } from "lucide-react";
import type { HoneypointCatalogItem } from "../../../../../contracts/src/network";
import { kindLabel } from "../model/catalog";

const icons = { file: FileKey, account: KeyRound, parasitic: Network, path: Route, command: Terminal };
export default function DeploymentRepository({ items, selectedId, onSelect, chooseHost, draftHost, openWarehouse }: {
  items: HoneypointCatalogItem[];
  selectedId?: string;
  onSelect: (id: string) => void;
  chooseHost: (id: string, catalogId?: string) => void;
  draftHost?: string;
  openWarehouse: () => void;
}) {
  const enabled = items.filter((item) => item.enabled);
  return <div className="repository">
    <div className="nav-caption">可用蜜点 <span>{String(enabled.length).padStart(2, "0")}</span></div>
    <p>从全局仓库选择配置，拖到节点或点击目标主机。</p>
    {enabled.map((item) => {
      const Icon = icons[item.kind];
      return <button key={item.id} draggable onDragStart={(event) => { event.dataTransfer.setData("application/honeyagent-template", item.id); event.dataTransfer.setData("text/plain", item.id); event.dataTransfer.effectAllowed = "copy"; onSelect(item.id); }} className={"template-card " + (selectedId === item.id ? "selected" : "")} onClick={() => { onSelect(item.id); if (draftHost) chooseHost(draftHost, item.id); }}><Icon size={19} /><span>{item.name}<small>{kindLabel(item.kind)}</small></span><span className="drag-dots">⠿</span></button>;
    })}
    {!enabled.length && <div className="repo-note"><Box size={14} />暂无可用配置。先在全局仓库添加蜜点。</div>}
    <button className="wide-button" onClick={openWarehouse}>打开全局蜜点仓库</button>
  </div>;
}
