import {
  Box,
  Database,
  FileKey,
  Globe,
  Hexagon,
  KeyRound,
  Terminal,
} from "lucide-react";
import type { TemplateId } from "../../types";
import type { WorkspaceContext } from "../../workspace/contracts";
import { templates } from "./data";
import type { useDeployment } from "./useDeployment";
const icons = {
  ssh: Terminal,
  web: Globe,
  database: Database,
  file: FileKey,
  credential: KeyRound,
  custom: Hexagon,
};
export default function DeploymentRepository({
  context,
  model,
  chooseHost,
}: {
  context: WorkspaceContext;
  model: ReturnType<typeof useDeployment>;
  chooseHost: (id: string, t?: TemplateId) => void;
}) {
  const { snapshot } = context.topology;
  const {
    instances,
    draft,
    setDraft,
    chosenTemplate,
    setChosenTemplate,
    showRecommendations,
    logs,
    recommendations,
    draftAsset,
    draftError,
    deploy,
  } = model;
  return (
    <div className="repository">
      <div className="nav-caption">
        蜜点仓库 <span>06</span>
      </div>
      <p>拖到节点，或选模板后点击目标</p>
      {templates.map((t) => {
        const I = icons[t.id];
        return (
          <button
            key={t.id}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData("application/honeyagent-template", t.id);
              e.dataTransfer.setData("text/plain", t.id);
              e.dataTransfer.effectAllowed = "copy";
              setChosenTemplate(t.id);
            }}
            className={
              "template-card " + (chosenTemplate === t.id ? "selected" : "")
            }
            onClick={() => {
              setChosenTemplate(t.id);
              if (draft) chooseHost(draft.host, t.id);
            }}
          >
            <I size={19} />
            <span>
              {t.name}
              <small>{t.subtitle}</small>
            </span>
            <span className="drag-dots">⠿</span>
          </button>
        );
      })}
      <div className="repo-note">
        <Box size={14} />
        选择诱饵类型
        <br />
        拖入拓扑配置部署位置
      </div>
    </div>
  );
}
