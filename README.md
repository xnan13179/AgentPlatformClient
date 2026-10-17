# AgentPlatformClient

TraceGrid Electron 客户端。当前 UI 为统一网络任务工作台：左侧任务会话、中间拓扑与日志、右侧节点详情和操作时间轴，底部紧凑对话输入栏。

## 启动

```powershell
npm ci
npm run dev
```

桌面渲染器开发地址为 http://127.0.0.1:5181/。桌面运行使用 `npm run desktop`；网页参考入口使用 `npm run dev:web`，默认端口 5182。请只启动一个占用对应端口的开发服务。

## 当前能力

输入 IPv4 主机或网段开启任务，以合成数据模拟资产发现、拓扑构建、体检分析、蜜点部署和研判溯源。每个阶段拆分为单次操作，可查看输出、证据和历史拓扑；点击节点可追溯发现记录。聊天支持右侧停靠、浮动拖动与展开。输入栏支持日志、聊天、报告开关以及节点/操作询问。

当前聊天为本地规则回复；尚未接入实际智能体、采集或部署。旧本机数据保留，新任务使用独立存储键，重新打开后运行任务暂停。

## 验证与构建

```powershell
npm test
npm run build
npm run test:desktop
npm run test:web
npm run test:modules
npm run package:win
```

普通测试仅使用合成数据。服务端实现属于 AgentPlatformServer；跨项目合同和架构属于 AgentPlatformDoc。领域规则、契约、API 客户端与 Electron 安全桥接保留用于后续接入。目录职责、公开入口与依赖边界见 [项目结构](docs/project-structure.md) 和 [工作台结构](docs/workbench-structure.md)。