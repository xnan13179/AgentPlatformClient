import type { HoneypointKind, TemplateId } from "../../../../../contracts/src/network";

type Field = { key: string; label: string; placeholder?: string; type?: "number" | "select"; options?: string[]; required?: boolean; hint?: string };
export const catalogKinds: { id: HoneypointKind; label: string; description: string; fields: Field[] }[] = [
  { id: "file", label: "文件蜜点", description: "配置带追踪标记的文档元信息", fields: [
    { key: "sourceName", label: "源文件名", placeholder: "例如：预算方案.docx", required: true, hint: "仅记录文件名；文件内容需由后端生成服务处理" },
    { key: "outputName", label: "输出文件名", placeholder: "例如：预算方案-蜜点.docx", required: true },
    { key: "alertDescription", label: "告警说明", placeholder: "触发时的说明" },
  ] },
  { id: "account", label: "账号蜜点", description: "配置用于诱导访问的连接账号", fields: [
    { key: "protocol", label: "连接类型", type: "select", options: ["Xshell", "FinalShell", "OpenVPN"], required: true },
    { key: "host", label: "目标地址", placeholder: "主机名或 IP", required: true },
    { key: "port", label: "目标端口", type: "number", placeholder: "22", required: true },
    { key: "username", label: "用户名", placeholder: "诱饵账号", required: true },
  ] },
  { id: "parasitic", label: "寄生蜜点", description: "配置现有服务的日志接入元信息", fields: [
    { key: "service", label: "服务名称", placeholder: "例如：Nginx", required: true },
    { key: "logSource", label: "日志来源", placeholder: "服务或日志标识", required: true },
    { key: "alertDescription", label: "告警说明" },
  ] },
  { id: "path", label: "路径蜜点", description: "配置站点中的诱饵 URL 路径", fields: [
    { key: "site", label: "站点标识", placeholder: "例如：业务门户", required: true },
    { key: "path", label: "URL 路径", placeholder: "/internal/report", required: true },
    { key: "response", label: "访问响应", type: "select", options: ["返回 404", "部署真实网页"], required: true },
    { key: "server", label: "Web 服务", type: "select", options: ["Nginx", "OpenResty"], required: true },
  ] },
  { id: "command", label: "命令蜜点", description: "配置可触发告警的诱饵命令", fields: [
    { key: "command", label: "命令名称", placeholder: "例如：backup-status", required: true },
    { key: "remotePath", label: "目标路径", placeholder: "/usr/local/bin", required: true },
    { key: "alertDescription", label: "告警说明" },
  ] },
];
export const kindLabel = (kind: HoneypointKind) => catalogKinds.find((entry) => entry.id === kind)?.label ?? kind;
export const kindTemplate: Record<HoneypointKind, TemplateId> = { file: "file", account: "credential", parasitic: "custom", path: "web", command: "ssh" };
export function validateCatalogItem(kind: HoneypointKind, name: string, config: Record<string, string>): string | null {
  if (!name.trim()) return "请填写配置名称。";
  const definition = catalogKinds.find((entry) => entry.id === kind)!;
  for (const field of definition.fields) {
    if (field.required && !config[field.key]?.trim()) return `请填写${field.label}。`;
  }
  if (kind === "account" && (!Number.isInteger(Number(config.port)) || Number(config.port) < 1 || Number(config.port) > 65535)) return "目标端口需在 1–65535 之间。";
  if (kind === "path" && !config.path.startsWith("/")) return "URL 路径必须以 / 开头。";
  return null;
}
