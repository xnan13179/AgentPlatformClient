# 任务工作台结构

一次左侧会话对应一次完整模拟任务。中间始终保留网络拓扑，下方是日志和紧凑输入栏；右侧通过轨迹、节点、报告、对话四个独立 Tab 展示内容，点击资产、证据或询问时切换到对应面板。

| 目录 | 职责 |
| --- | --- |
| apps/web、apps/browser | 桌面渲染器与网页入口 |
| packages/workbench/src/Shell.tsx | 统一工作台入口 |
| workspace/mission/MissionWorkspace.tsx | 三栏组装与面板开关 |
| workspace/mission/model | 任务、节点、操作、会话类型 |
| workspace/mission/state | 会话隔离、本机持久化、模拟进度与历史选择 |
| workspace/mission/ui | Inspector 详情 Tab、GraphScene 图坐标与交互、GraphAsset 设备造型、时间轴、聊天、输入栏 |
| packages/domain/mission.mjs | 无 UI 依赖的模拟操作生成与历史投影 |
| packages/contracts、packages/api-client | 保留的跨端契约与运输能力，当前模拟工作台尚未调用 |
| apps/desktop | Electron 主进程与安全桥接 |

模拟数据按资产发现、拓扑构建、体检分析、蜜点部署、研判溯源分阶段产生，每个操作有稳定 ID、输出和证据 ID。历史图从操作日志投影，不修改最新任务；任务恢复为暂停。新数据使用 honeyagent.mission.v1，旧任务存储保留。

当前聊天是本地上下文规则回复，所有资产、连接、风险和部署均为合成演示，不执行网络操作。旧三个页面、模块切换、平台设置面板和对应交互测试已删除；领域规则和安全通信测试仍保留。