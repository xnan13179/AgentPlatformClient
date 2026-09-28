import { Check, Hexagon, Sparkles } from "lucide-react";
import type { Deployment } from "../../../types";
import type { HoneypointCatalogItem } from "../../../../../contracts/src/network";
import type { WorkspaceContext } from "../../../workspace/contracts";
import { deployable, templates } from "../model/data";
import { catalogKinds, kindLabel } from "../model/catalog";
import type { useDeployment } from "../state/useDeployment";
export default function DeploymentInspector({
  context,
  model,
  chooseHost,
  catalog,
}: {
  context: WorkspaceContext;
  model: ReturnType<typeof useDeployment>;
  chooseHost: (id: string, t?: string) => void;
  catalog: HoneypointCatalogItem[];
}) {
  const { snapshot } = context.topology;
  const catalogItem = catalog.find((item) => item.id === model.draft?.catalogId);
  const {
    draft,
    setDraft,
    showRecommendations,
    logs,
    recommendations,
    draftAsset,
    draftError,
    deploy,
  } = model;
  return (
    <>
      <div className="detail-emblem purple-emblem">
        <Hexagon size={29} />
      </div>
      <h2>{draft ? "部署预览" : "选择部署位置"}</h2>
      <p className="detail-subtitle">
        {draft ? draftAsset?.name : "从仓库拖放，或点击蓝色节点"}
      </p>
      {draft ? (
        <>
          <div className="preview-banner">
            <span className="dot amber" />
            草稿 · 尚未执行
          </div>
          {catalogItem && <div className="catalog-preview"><strong>{catalogItem.name} · {kindLabel(catalogItem.kind)}</strong>{catalogKinds.find((kind) => kind.id === catalogItem.kind)?.fields.map((field) => catalogItem.config[field.key] && <div key={field.key}><span>{field.label}</span><span>{catalogItem.config[field.key]}</span></div>)}<small>配置来自全局仓库。以下监听参数仅用于本地模拟预览。</small></div>}
          <label>
            目标主机
            <select
              value={draft.host}
              onChange={(e) => chooseHost(e.target.value, draft.catalogId ?? draft.template)}
            >
              {snapshot.nodes.filter(deployable).map((n) => (
                <option key={n.id} value={n.id}>
                  {n.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            蜜点类型
            <select value={draft.catalogId ?? draft.template} onChange={(e) => chooseHost(draft.host, e.target.value)}>
              {draft.catalogId ? catalog.filter((item) => item.enabled || item.id === draft.catalogId).map((item) => <option key={item.id} value={item.id}>{item.name}</option>) : templates.map((t) => <option key={t.id} value={t.id}>{t.name}（旧演示）</option>)}
            </select>
          </label>
          <label>
            目标资产 IP
            <input
              value={draft.ip}
              onChange={(e) => setDraft({ ...draft, ip: e.target.value })}
            />
            <small>仅接受目标主机当前已知 IP</small>
          </label>
          <label>
            位置占位端口
            <input
              type="number"
              min="1"
              max="65535"
              value={draft.port || ""}
              onChange={(e) =>
                setDraft({ ...draft, port: Number(e.target.value) })
              }
            />
          </label>
          {!draft.catalogId && (
            <>
              <label>
                模拟镜像引用
                <input
                  placeholder="registry/image:tag"
                  value={draft.image}
                  onChange={(e) => setDraft({ ...draft, image: e.target.value })}
                />
                <small>demo/ 为示例引用，不保证存在真实镜像</small>
              </label>
              <label>
                交互等级
                <select
                  value={draft.level}
                  onChange={(e) => setDraft({ ...draft, level: e.target.value as Deployment["level"] })}
                >
                  <option>低交互</option>
                  <option>中交互</option>
                  <option>高交互</option>
                </select>
              </label>
            </>
          )}
          <div className={"validation " + (draftError ? "bad" : "good")}>
            {draftError || "预检通过：目标可用，未发现已知端口冲突。"}
          </div>
          <button
            className="primary wide-button"
            disabled={!!draftError}
            onClick={deploy}
          >
            <Check size={16} />
            确认模拟部署
          </button>
          <button className="wide-button" onClick={() => setDraft(null)}>
            取消预览
          </button>
        </>
      ) : (
        <div className="insight-card">
          <Sparkles size={17} />
          <h3>让诱饵贴近真实业务</h3>
          <p>
            蓝色光圈为可部署主机，紫色虚线为规则推荐，六边形为蜜点实例。置灰节点不能部署。
          </p>
        </div>
      )}
      {showRecommendations && (
        <div className="detail-section">
          <h3>推荐位置</h3>
          {recommendations.map((r) => (
            <button
              className="recommendation-item"
              key={r.id}
              onClick={() => chooseHost(r.id)}
            >
              <strong>{snapshot.nodes.find((n) => n.id === r.id)?.name}</strong>
              <small>{r.reason}</small>
            </button>
          ))}
        </div>
      )}
      {logs.length > 0 && (
        <div className="detail-section">
          <h3>执行记录 · 模拟</h3>
          {logs.slice(0, 5).map((l, i) => (
            <p className="execution-log" key={i}>
              {l}
            </p>
          ))}
        </div>
      )}
    </>
  );
}
