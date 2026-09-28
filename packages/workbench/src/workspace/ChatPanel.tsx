import { ArrowUp, Sparkles, Square } from "lucide-react";
import type { RefObject } from "react";
import type { Job } from "../task/state/taskModel";
import { jobLabels } from "../task/ui/JobPanel";
import { browserOnly } from "../runtime";
import type { Task } from "../task/state/taskModel";
import type { Message } from "../types";
import type { WorkspaceModule } from "./contracts";
type Props = {
  task: Task;
  title: string;
  assistant: WorkspaceModule["assistant"];
  chatOpen: boolean;
  pending: string | null;
  job: Job;
  statusLabel?: string;
  messages: Message[];
  threadRef: RefObject<HTMLDivElement | null>;
  chatRef: RefObject<HTMLTextAreaElement | null>;
  send: (text?: string) => void;
  live: boolean;
  input: string;
  setInput: (text: string) => void;
  setLive: (live: boolean) => void;
  ai: { configured: boolean };
  setSettings: (open: boolean) => void;
  includeContext: boolean;
  setIncludeContext: (include: boolean) => void;
};
export default function ChatPanel({
  task,
  title,
  assistant,
  chatOpen,
  pending,
  job,
  statusLabel,
  messages,
  threadRef,
  chatRef,
  send,
  live,
  input,
  setInput,
  setLive,
  ai,
  setSettings,
  includeContext,
  setIncludeContext,
}: Props) {
  return (
    <section className="chat-page" hidden={!chatOpen} aria-label="AI 聊天界面">
      <div className="chat-page-heading">
        <span className="spark-box">
          <Sparkles size={22} />
        </span>
        <div>
          <span className="eyebrow">HONEYAGENT COPILOT</span>
          <h1>和 AI 一起探索网络</h1>
          <p>
            {task.title} · {pending ? "正在生成回答" : statusLabel ?? jobLabels[job.status]}
          </p>
        </div>
      </div>
      <div className="chat-body" id={task.id + "-chat"}>
        <div className="chat-thread" ref={threadRef}>
          {messages.map((m) => (
            <div key={m.id} className={"chat-message " + m.role}>
              {m.role === "assistant" && (
                <div className="message-heading">
                  <Sparkles size={14} />
                  HoneyAgent{" "}
                  <small>
                    {m.mode === "live"
                      ? "硅基流动"
                      : m.mode === "system"
                        ? "服务端事件"
                        : "本地演示"}
                    {m.context ? " · " + m.context : ""}
                  </small>
                </div>
              )}
              <p>
                {m.text || "正在连接模型…"}
                {m.pending && <span className="typing-cursor" />}
              </p>
            </div>
          ))}
        </div>
        <div className="composer-wrap">
          <div className="suggestions">
            {assistant.suggestions.map((t) => (
              <button key={t} disabled={!!pending} onClick={() => send(t)}>
                {t} ↗
              </button>
            ))}
          </div>
          <form
            className="composer"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <div className="composer-context">
              <span>⌘ {title}</span>
              <span>{assistant.label}</span>
            </div>
            <textarea
              ref={chatRef}
              aria-label="发送 AI 指令"
              placeholder={
                live ? "向硅基流动模型提问…" : "描述你的目标，或询问当前工作区…"
              }
              maxLength={5000}
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            <div className="composer-bottom">
              <div>
                <select
                  aria-label="AI 模式"
                  value={live ? "live" : "demo"}
                  disabled={!!pending}
                  onChange={(e) => {
                    setLive(e.target.value === "live");
                    if (e.target.value === "live" && !ai.configured)
                      setSettings(true);
                  }}
                >
                  <option value="demo">✧ 本地演示</option>
                  {!browserOnly && <option value="live">✧ 硅基流动</option>}
                </select>
                {live && (
                  <label className="context-consent">
                    <input
                      type="checkbox"
                      checked={includeContext}
                      onChange={(e) => setIncludeContext(e.target.checked)}
                    />
                    发送当前资产 / 事件摘要
                  </label>
                )}
              </div>
              {pending ? (
                <button
                  type="button"
                  className="send-button"
                  aria-label="停止 AI 回答"
                  onClick={() => void window.honeyagent?.cancel(pending)}
                >
                  <Square size={15} />
                </button>
              ) : (
                <button
                  className="send-button"
                  aria-label="发送消息"
                  disabled={!input.trim()}
                >
                  <ArrowUp size={18} />
                </button>
              )}
            </div>
          </form>
          <div className="composer-footnote">
            {live
              ? "真实模型回复 · 建议不会自动执行 · 页面摘要按开关发送"
              : "本地规则回复 · 扫描与部署均为演示"}
            <span>Shift + Enter 换行</span>
          </div>
        </div>
      </div>
    </section>
  );
}
