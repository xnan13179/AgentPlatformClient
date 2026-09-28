import "./styles.css";
import { ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { useStored } from "../../task/state/storage";
import TaskActivity from "../../workspace/TaskActivity";
import type {
  WorkspaceContext,
  WorkspaceModule,
} from "../../workspace/contracts";
import type { AttackView } from "./ui/AttackCanvas";
import AttackCanvas from "./ui/AttackCanvas";
import AttributionInspector from "./ui/AttributionInspector";
import { events } from "./model/data";
export function useAttributionModule(
  context: Pick<
    WorkspaceContext,
    "taskId" | "job" | "navigate" | "openDetails"
  >,
): WorkspaceModule {
  const id = context.taskId;
  const [rightView, setRightView] = useStored(
    id + ".analysis.rightView",
    "details",
  );
  const [attackView, setAttackView] = useStored<AttackView>(
      id + ".attackView",
      "chain",
    ),
    [cursor, setCursor] = useStored(id + ".cursor", 4),
    [playing, setPlaying] = useState(false),
    [eventId, setEventId] = useStored(id + ".eventId", events[4].id),
    [detailTab, setDetailTab] = useStored<"event" | "evidence" | "conclusion">(
      id + ".detailTab",
      "event",
    );
  const event = events.find((e) => e.id === eventId) || events[0];
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () => setCursor((c) => Math.min(c + 1, events.length - 1)),
      1700,
    );
    return () => clearInterval(timer);
  }, [playing]);
  useEffect(() => {
    setEventId(events[cursor].id);
    if (cursor === events.length - 1) setPlaying(false);
  }, [cursor]);
  const details = (
    <AttributionInspector
      event={event}
      detailTab={detailTab}
      setDetailTab={setDetailTab}
    />
  );
  const risk = (
    <>
      <div className="insight-card">
        <h3>{event.title}</h3>
        <p>{event.conclusion}</p>
      </div>
      <div className="detail-section">
        <h3>支持依据</h3>
        {event.supports.map((t) => (
          <p className="support" key={t}>
            {t}
          </p>
        ))}
        <h3>待核实</h3>
        {event.against.map((t) => (
          <p className="uncertainty" key={t}>
            {t}
          </p>
        ))}
      </div>
    </>
  );
  const connections = (
    <>
      <div className="kv-list">
        {[
          ["来源", event.source],
          ["目标", event.target],
          ["账户", event.account],
          ["协议", event.protocol],
          ["技术", event.technique],
        ].map(([k, v]) => (
          <div key={k}>
            <span>{k}</span>
            <b>{v}</b>
          </div>
        ))}
      </div>
      {event.evidence.map((e) => (
        <details className="evidence-card" key={e.id} open>
          <summary>
            {e.id} · {e.kind}
          </summary>
          <p>{e.summary}</p>
          <pre>{e.raw}</pre>
        </details>
      ))}
    </>
  );
  return {
    id: "analysis",
    title: "归因分析",
    eyebrow: "THREAT INVESTIGATION",
    summary: "追踪攻击过程，沿证据还原事实",
    inspectorTitle: "调查上下文",
    detailLabel: "研判",
    footer: "关联事件，追溯攻击路径",
    footerHint: "选择事件查看日志、关联依据与研判结论",
    rightView,
    setRightView,
    heading: (
      <span className="case-badge">
        <ShieldCheck size={17} />
        证据驱动 · 身份未定
      </span>
    ),
    workspace: (
      <AttackCanvas
        view={attackView}
        setView={setAttackView}
        cursor={cursor}
        setCursor={setCursor}
        playing={playing}
        setPlaying={setPlaying}
        selected={eventId}
        onSelect={(e) => {
          setEventId(e.id);
          context.openDetails();
        }}
      />
    ),
    inspector:
      rightView === "details" ? (
        details
      ) : rightView === "activity" ? (
        <TaskActivity job={context.job} />
      ) : rightView === "risk" ? (
        risk
      ) : (
        connections
      ),
    onDeactivate: () => setPlaying(false),
    assistant: {
      label: event.title,
      suggestions: ["播放攻击链", "解释当前事件"],
      context: {
        type: "虚构演示案例",
        event,
        visibleEvents: events
          .slice(0, cursor + 1)
          .map((e) => ({ title: e.title, time: e.time, status: e.status })),
      },
      reply: () =>
        `当前事件：${event.title}。\n${event.conclusion}\n支持证据：${event.evidence.map((e) => e.id).join("、") || "无"}。\n不确定性：${event.against.join("；")}\n无法识别攻击者组织。`,
      actions: [
        {
          id: "analysis.play",
          matches: (text) => /回放|播放|攻击链/.test(text),
          run: () => {
            context.navigate("analysis");
            setCursor(0);
            setPlaying(true);
            return "开始回放虚构演示案例。动画只展示事件顺序，不证明因果。";
          },
        },
      ],
    },
  };
}
