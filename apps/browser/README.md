# HoneyAgent 网页参考入口

本仓库负责 Electron 客户端。网页入口用于演示共享工作台，正式 B/S 项目由 AgentPlatformBrowser 维护。

## 启动

在本仓库运行 `npm ci`、`npm run dev:web`，访问 http://127.0.0.1:5182 。构建运行 `npm run build:web`，产物位于 `dist-web/`。

通过 `npm run export:web` 导出的独立源码包使用 `npm run dev` 和 `npm run build`。

## 当前界面

一次会话绑定一次任务。中心展示共享数据驱动的 2D/3D 拓扑；右侧查看节点、操作证据与五阶段时间线。支持历史回放、日志、报告和右侧/浮动/展开对话。

当前全部执行结果和回复均为静态规则模拟，不执行真实网络探测或蜜点部署。任务与对话保存在本地，恢复时保留已有记录。

## 开发边界

- `packages/workbench/src/workspace/mission/ui`：独立展示组件。
- `packages/workbench/src/workspace/mission/state`：会话状态和模拟调度。
- `packages/workbench/src/workspace/mission/model`：界面类型。
- `packages/domain/mission.mjs`：范围验证、合成操作与历史图投影。
- `packages/contracts`、`packages/api-client`：接口契约和传输适配。

后端接入应通过独立适配层转换事件，并保留操作来源、证据与历史快照。不要将传输逻辑写入画布，不要把密钥写入前端。跨项目复用通过版本化契约或包协调。
