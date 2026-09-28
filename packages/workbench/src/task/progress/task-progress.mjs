const recordLabels = {
  interface: "接口",
  ip: "IP 地址",
  mac: "MAC 地址",
  subnet: "网段",
  name: "名称",
  destination: "目的网段",
  nextHop: "下一跳",
  metric: "优先级",
  observer: "观测设备",
  state: "缓存状态",
  target: "目标",
  ports: "端口",
  result: "结果",
  id: "记录编号",
};
const formatRecord = (r) =>
  Object.entries(r)
    .map(
      ([k, v]) =>
        `${recordLabels[k] || k}：${typeof v === "object" ? JSON.stringify(v) : String(v)}`,
    )
    .join(" · ");
// Read-only projection: execution records stay in the owning task, independent of UI.
/** @param {import('../../../../contracts/src/execution').ExecutionPlan} plan
 * @param {import('../../../../contracts/src/server-run').ServerRun | null} run
 * @param {import('../../../../contracts/src/network').Snapshot | undefined} sample */
export function describeProgress(plan, run = null, sample = undefined) {
  const demo = plan.executor === "demo";
  const activities = {
    discovery: "查找范围内的设备",
    services: "整理端口与网络记录",
    connections: "核对连接依据",
    risks: "检查已知风险线索",
    placement: "整理布点建议",
    report: "汇总本次结果",
  };
  return plan.steps.map((step) => {
    const events = plan.events.filter((e) => e.stepId === step.id);
    const evidence = plan.evidence.find((e) => e.id === step.evidenceId);
    const inventory = run?.inventory?.steps.find((s) => s.id === step.id);
    const rows = [];
    const issues = [];
    const status = inventory?.status || step.status;
    let doing = activities[step.id] || step.title;
    if (inventory) {
      rows.push(...inventory.records.map((r) => formatRecord(r)));
      issues.push(...inventory.notes);
      if (inventory.omitted)
        issues.push(`还有 ${inventory.omitted} 条记录未返回。`);
      if (inventory.error) issues.push(inventory.error);
      doing = `${run.inventory.executionPoint} · 第 ${inventory.attempts} 次读取`;
    }
    if (run?.collection && step.id === "discovery") {
      const c = run.collection;
      const names = {
        open: "开放",
        closed: "拒绝连接",
        timeout: "超时",
        error: "失败",
      };
      rows.push(
        ...c.results.map(
          (r) =>
            `${r.target}：${r.ports.map((p) => p.port + " " + names[p.status]).join("、")}${r.note ? "；" + r.note : ""}`,
        ),
      );
      issues.push(
        ...c.results
          .filter((r) =>
            r.ports.some((p) => ["error", "timeout"].includes(p.status)),
          )
          .map((r) => `${r.target} 存在超时或失败，不能据此断定设备不存在。`),
      );
      doing = `已处理 ${c.processed} / ${c.targets.length} 台${c.activeTarget ? " · 正在检查 " + c.activeTarget : ""}`;
    }
    if (evidence) {
      rows.push(
        evidence.summary,
        ...evidence.records.map((r) => formatRecord(r)),
      );
      issues.push(`来源：${evidence.source}；人工或导入结果，未经独立验证。`);
    }
    if (step.reason) issues.push(step.reason);
    if (demo && !evidence && ["running", "completed"].includes(status)) {
      const count = Math.min(
        plan.scope.length,
        Math.floor(
          Math.min(1, step.elapsed / (plan.duration / 6)) * plan.scope.length,
        ),
      );
      rows.push(
        `演示进度：${count} / ${plan.scope.length} 个范围目标；不表示这些目标已经通过真实检查。`,
      );
      const hints = {
        services: "展示服务整理流程；当前没有执行端口连接或版本识别。",
        connections: "展示连接核对流程；演示进度不会生成新的连接证据。",
        risks: "展示风险复核流程；未执行漏洞验证。",
        placement: "展示布点建议流程；未向设备部署蜜点。",
        report: "汇总本次步骤记录；跳过与人工提交仍保留各自来源。",
      };
      if (hints[step.id]) rows.push(hints[step.id]);
      if (step.id === "discovery")
        rows.push(...plan.scope.slice(0, count).map((ip) => `演示目标：${ip}`));
      if (sample) {
        const assets = sample.nodes.filter((a) => plan.scope.includes(a.ip));
        const shown = assets.slice(0, count);
        if (step.id === "discovery")
          rows.push(
            ...shown.map(
              (a) => `${a.name} · ${a.ip} · 类型 ${a.type || "待识别"}`,
            ),
          );
        if (step.id === "services")
          rows.push(
            ...shown.map(
              (a) =>
                `${a.name} (${a.ip}) · 已有记录中的端口：${a.ports.length ? a.ports.join("、") : "未记录"}`,
            ),
          );
        if (step.id === "connections")
          rows.push(
            ...sample.edges
              .slice(
                0,
                Math.floor(
                  sample.edges.length *
                    Math.min(1, step.elapsed / (plan.duration / 6)),
                ),
              )
              .map(
                (e) =>
                  `${sample.nodes.find((a) => a.id === e.source)?.name || e.source} → ${sample.nodes.find((a) => a.id === e.target)?.name || e.target} · ${{ physical: "邻居连接", inferred: "推测关系", communication: "通信记录" }[e.kind]} · ${e.evidence.length} 条已有依据`,
              ),
          );
        if (step.id === "risks")
          rows.push(
            ...shown.map(
              (a) =>
                `${a.name} · ${a.risk ? "已有风险标记，需进一步核实" : "没有已有风险标记，不代表安全"}`,
            ),
          );
        if (step.id === "placement")
          rows.push(
            ...shown.map(
              (a) =>
                `${a.name} · ${a.managed ? "已纳管，可供后续评估布点" : "未纳管，需先确认管理权限"}`,
            ),
          );
        if (step.id === "report")
          rows.push(
            `已有数据：${assets.length} 台资产、${sample.edges.length} 条关系；本次仅回放流程。`,
            ...sample.warnings,
          );
      }
      doing = "演示 · " + doing;
    }
    const waiting = step.dependsOn.filter(
      (id) =>
        !["completed", "reported", "reused", "skipped"].includes(
          plan.steps.find((s) => s.id === id)?.status || "",
        ),
    );
    if (status === "pending") doing = "计划执行：" + doing;
    if (
      ["completed", "reported", "reused", "skipped", "failed"].includes(status)
    )
      doing =
        "本步骤状态：" +
        {
          completed: "已结束",
          reported: "人工提交",
          reused: "复用结果",
          skipped: "未执行",
          failed: "执行失败",
        }[status] +
        "；" +
        doing;
    const next =
      plan.status === "cancelled" &&
      !["completed", "reported", "reused", "skipped"].includes(status)
        ? "任务已取消，本步骤尚未完成。"
        : status === "waiting_manual"
          ? "请补充本步骤的结果文件，包含来源、时间及范围内每个目标的记录。"
          : status === "failed"
            ? "查看错误原因后重试；此前保存的结果会保留。"
            : status === "skipped"
              ? "本步骤未执行，不能作为检查通过的依据。"
              : plan.status === "cancelled" &&
                  !["completed", "reported", "reused", "skipped"].includes(
                    status,
                  )
                ? "任务已取消，本步骤尚未完成。"
                : plan.status === "paused" &&
                    ["running", "pending"].includes(status)
                  ? "任务已暂停，继续后从现有进度执行。"
                  : status === "pending"
                    ? `等待${waiting.length ? waiting.map((id) => plan.steps.find((s) => s.id === id)?.title).join("、") : "调度执行"}。`
                    : status === "running"
                      ? "结果持续追加，可以先查看已经保存的内容。"
                      : "结果已保留，可随时展开查看。";
    return {
      id: step.id,
      title: step.title,
      status,
      doing,
      rows,
      issues,
      next,
      events,
    };
  });
}
