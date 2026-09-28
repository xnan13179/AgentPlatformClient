import {
  ChevronRight,
  Clock3,
  GitBranch,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import type { AttackEvent } from "../../../types";
import { attackLinks, events } from "../model/data";
export type AttackView = "chain" | "entities" | "timeline";
const positions = [
  { x: 115, y: 135 },
  { x: 345, y: 135 },
  { x: 575, y: 135 },
  { x: 575, y: 345 },
  { x: 345, y: 345 },
  { x: 115, y: 345 },
];
const statusLabel = {
  confirmed: "观测确认",
  inferred: "关联推断",
  honeypot: "蜜点证据",
  missing: "尚缺证据",
};
export default function AttackCanvas({
  view,
  setView,
  cursor,
  setCursor,
  playing,
  setPlaying,
  selected,
  onSelect,
}: {
  view: AttackView;
  setView: (v: AttackView) => void;
  cursor: number;
  setCursor: (v: number) => void;
  playing: boolean;
  setPlaying: (v: boolean) => void;
  selected: string;
  onSelect: (e: AttackEvent) => void;
}) {
  const active = events[cursor];
  return (
    <div className="investigation">
      <div className="investigation-toolbar">
        <div className="segmented">
          {(
            [
              ["chain", "攻击链", GitBranch],
              ["entities", "实体关系", ShieldAlert],
              ["timeline", "时间线", Clock3],
            ] as const
          ).map(([v, l, I]) => (
            <button
              key={v}
              className={view === v ? "active" : ""}
              onClick={() => setView(v)}
            >
              <I size={14} />
              {l}
            </button>
          ))}
        </div>
        <span className="scenario-tag">案例 SW-2026-009 · 虚构演示</span>
      </div>
      {view === "chain" ? (
        <div className="attack-canvas">
          <div className="canvas-coordinate">
            ATTACK RECONSTRUCTION<span>记录事实，追踪假设</span>
          </div>
          <svg viewBox="0 0 720 465" aria-label="攻击链画布">
            <defs>
              <pattern
                id="attack-grid"
                width="22"
                height="22"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="1" cy="1" r=".7" fill="#33455e" />
              </pattern>
              <marker
                id="attack-arrow"
                markerWidth="7"
                markerHeight="7"
                refX="6"
                refY="3.5"
                orient="auto"
              >
                <path d="M0 0L7 3.5L0 7" fill="#896cd2" />
              </marker>
              <filter id="attack-glow">
                <feGaussianBlur stdDeviation="3" />
              </filter>
            </defs>
            <rect
              width="720"
              height="465"
              fill="url(#attack-grid)"
              opacity=".4"
            />
            {attackLinks.map((l, i) => {
              const a = positions[i],
                b = positions[i + 1],
                isVisible = i + 1 <= cursor;
              let d =
                i === 2
                  ? `M${a.x},${a.y + 39} L${b.x},${b.y - 39}`
                  : `M${a.x + (b.x > a.x ? 85 : -85)},${a.y} L${b.x + (b.x > a.x ? -85 : 85)},${b.y}`;
              return (
                <g key={l.from} opacity={isVisible ? 1 : 0.12}>
                  <path
                    d={d}
                    className="attack-link"
                    markerEnd="url(#attack-arrow)"
                  />
                  {isVisible && playing && (
                    <circle r="4" fill="#c6aaff" className="travel-particle">
                      <animateMotion
                        dur="1.8s"
                        repeatCount="indefinite"
                        path={d}
                      />
                    </circle>
                  )}
                  <text
                    className="link-label"
                    x={(a.x + b.x) / 2 + (i === 2 ? 12 : 0)}
                    y={(a.y + b.y) / 2 - 12}
                    textAnchor={i === 2 ? "start" : "middle"}
                  >
                    {l.label}
                  </text>
                </g>
              );
            })}
            {events.map((e, i) => {
              const pos = positions[i],
                revealed = i <= cursor;
              return (
                <g
                  key={e.id}
                  className={`attack-node ${e.status} ${selected === e.id ? "selected" : ""} ${i === cursor ? "current" : ""} ${revealed ? "revealed" : "future"}`}
                  transform={`translate(${pos.x},${pos.y})`}
                  role="button"
                  tabIndex={revealed ? 0 : -1}
                  aria-label={`${e.title} ${revealed ? statusLabel[e.status] : "尚未回放"}`}
                  onClick={() => {
                    if (revealed) onSelect(e);
                  }}
                  onKeyDown={(k) => {
                    if (k.key === "Enter" && revealed) onSelect(e);
                  }}
                >
                  <rect
                    className="attack-aura"
                    x="-89"
                    y="-43"
                    width="178"
                    height="86"
                    rx="13"
                  />
                  <rect
                    className="attack-card"
                    x="-85"
                    y="-39"
                    width="170"
                    height="78"
                    rx="10"
                  />
                  <circle cx="-67" cy="-19" r="3" />
                  <text className="attack-step" x="-56" y="-15">
                    0{i + 1} / {revealed ? statusLabel[e.status] : "等待回放"}
                  </text>
                  <text className="attack-title" x="-67" y="6">
                    {e.title}
                  </text>
                  <text className="attack-subtitle" x="-67" y="25">
                    {e.subtitle}
                  </text>
                  <text className="attack-time" textAnchor="middle" y="64">
                    {e.time}
                  </text>
                </g>
              );
            })}
          </svg>
          <div className="attack-legend">
            <span>
              <i className="red" />
              观测确认
            </span>
            <span>
              <i className="amber" />
              推断
            </span>
            <span>
              <i className="purple" />
              蜜点
            </span>
            <span>
              <i className="gray" />
              缺证据
            </span>
            <span>虚线为待验证关联，动画仅表示回放方向</span>
          </div>
        </div>
      ) : view === "entities" ? (
        <div className="entity-canvas">
          <div className="canvas-coordinate">
            ENTITY INTELLIGENCE<span>实线对应样例记录 · 不推定攻击者身份</span>
          </div>
          <svg viewBox="0 0 720 440" aria-label="实体关系图">
            <defs>
              <pattern
                id="entity-dots"
                width="22"
                height="22"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="1" cy="1" r=".7" fill="#33455e" />
              </pattern>
            </defs>
            <rect
              width="720"
              height="440"
              fill="url(#entity-dots)"
              opacity=".4"
            />
            {events
              .slice(0, cursor + 1)
              .filter((e) => e.evidence.length)
              .map((e, i) => {
                const x = 100 + i * 128,
                  y = i % 2 ? 320 : 90;
                return (
                  <g
                    key={e.id}
                    onClick={() => onSelect(e)}
                    role="button"
                    tabIndex={0}
                    aria-label={`查看${e.title}的实体证据`}
                    onKeyDown={(k) => {
                      if (k.key === "Enter") onSelect(e);
                    }}
                  >
                    <line
                      x1="360"
                      y1="210"
                      x2={x}
                      y2={y}
                      className="entity-line"
                    />
                    <text
                      x={(360 + x) / 2}
                      y={(210 + y) / 2 - 7}
                      className="link-label"
                      textAnchor="middle"
                    >
                      {e.evidence[0].id}
                    </text>
                    <circle
                      cx={x}
                      cy={y}
                      r="28"
                      className={"entity-orb " + e.status}
                    />
                    <text
                      x={x}
                      y={y + 5}
                      className="entity-icon"
                      textAnchor="middle"
                    >
                      {i === 0 ? "IP" : i === 2 ? "@" : "▣"}
                    </text>
                    <text
                      x={x}
                      y={y + 47}
                      textAnchor="middle"
                      className="entity-label"
                    >
                      {i === 0 ? e.source : i === 2 ? e.account : e.target}
                    </text>
                  </g>
                );
              })}
            <circle cx="360" cy="210" r="45" className="entity-center" />
            <text x="360" y="206" textAnchor="middle" className="entity-label">
              调查案例
            </text>
            <text x="360" y="224" textAnchor="middle" className="link-label">
              SW-009
            </text>
          </svg>
          <p className="entity-note">
            连线表示记录中的实体关联。域名、文件 Hash
            与攻击组织均无数据，不补造。
          </p>
        </div>
      ) : (
        <div className="event-table">
          <div className="table-head">
            <span>时间 / 阶段</span>
            <span>观测事件</span>
            <span>证据</span>
          </div>
          {events.map((e, i) => (
            <button
              key={e.id}
              className={`event-row ${selected === e.id ? "active" : ""} ${i > cursor ? "muted-row" : ""}`}
              onClick={() => {
                setPlaying(false);
                setCursor(i);
                onSelect(e);
              }}
            >
              <span className="mono">
                {e.time}
                <small>{statusLabel[e.status]}</small>
              </span>
              <span>
                {e.title}
                <small>
                  {e.source} → {e.target}
                </small>
              </span>
              <span className="evidence-count">
                {e.evidence.length ? e.evidence[0].id : "证据缺口"}
                <ChevronRight size={14} />
              </span>
            </button>
          ))}
        </div>
      )}
      <div className="replay-panel">
        <div className="replay-heading">
          <div>
            <span className="eyebrow">EVENT PLAYBACK</span>
            <strong>
              {active.time} <span>{active.title}</span>
            </strong>
          </div>
          <div className="replay-buttons">
            <button
              title="从头回放"
              onClick={() => {
                setCursor(0);
                setPlaying(false);
                onSelect(events[0]);
              }}
            >
              <RotateCcw size={15} />
            </button>
            <button
              className="primary"
              onClick={() => {
                if (cursor === events.length - 1) setCursor(0);
                setPlaying(!playing);
              }}
            >
              {playing ? <Pause size={14} /> : <Play size={14} />}{" "}
              {playing ? "暂停" : "播放攻击链"}
            </button>
          </div>
        </div>
        <input
          aria-label="攻击事件回放进度"
          type="range"
          min="0"
          max={events.length - 1}
          step="1"
          value={cursor}
          onChange={(e) => {
            const i = +e.target.value;
            setPlaying(false);
            setCursor(i);
            onSelect(events[i]);
          }}
        />
        <div className="timeline-ticks">
          {events.map((e, i) => (
            <button
              key={e.id}
              className={i <= cursor ? "passed" : ""}
              onClick={() => {
                setPlaying(false);
                setCursor(i);
                onSelect(e);
              }}
            >
              <i />
              {e.time}
              <small>{e.title}</small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
