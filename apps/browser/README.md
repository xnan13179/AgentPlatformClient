# HoneyAgent 网页前端参考版

> **仅供参考。** 本团队负责 C/S 客户端开发与维护。此网页入口是从客户端提取的可运行 UI/交互参考，不是 B/S 正式方案。B/S 产品形式、页面布局、技术选型、功能实现和部署方式均由 B/S 团队自行决定，可选择复用、调整或不采用。下文为现有参考实现的运行说明，不对 B/S 团队作实现约束。

React + TypeScript + Vite，无 Electron 运行依赖。保留网络拓扑、蜜点部署、归因分析、独立任务、聊天与右侧详情 UI。业务执行、在线模型、认证和服务端由 B/S 团队接入。

## 本地启动

安装 Node.js 22.12 以上版本（建议 24），在解压后的源码目录执行：

```sh
npm ci
npm run dev
```

打开 http://127.0.0.1:5182 。开发终端需要保持运行。

```sh
npm run build
npm run preview
```

产物在 `dist-web/`，可交给 Nginx 等静态服务器；相对资源路径支持子目录部署。不要直接双击 index.html，应通过 HTTP/HTTPS 打开。静态包附有 `serve.mjs`，安装 Node 后运行 `node serve.mjs` 即可本地查看，无需 npm 安装。

## 参考实现范围

- 拓扑：2D/3D、逐节点发现动画、选择详情、分区布局、JSON 导入与基于观测的关系推导。
- 蜜点：模板选择、目标节点、配置预览、本地模拟部署状态。
- 归因：样例攻击链、实体关系、可控制回放的时间线、证据详情。
- 任务与聊天：浏览器本地保存独立任务、规则回复、执行计划与进度演示。

这是前端参考实现，不包含真实扫描、远程部署、在线 AI 或真实攻击者识别。没有后端也能运行。密钥、用户数据、Windows 程序均不在包内。

## B/S 接入位置与边界

| 目录 | 职责 |
| --- | --- |
| apps/browser | 浏览器入口、构建、部署 CSP |
| packages/workbench/src | React 展示与交互 |
| packages/workbench/src/features | topology / deployment / attribution 独立模块 |
| packages/domain | 与 UI 无关的图推导、部署与执行计划规则 |
| packages/contracts | 数据类型与接口契约参考 |
| packages/api-client | 现有 C/S HTTP/SSE 实现参考，不是 B/S 必须采用的后端 |

尽量降低与 UI 的耦合：业务状态、规则和传输逻辑不要写进画布或页面组件。接入服务时在适配层把返回值转换为契约数据，让 2D/3D 共用同一份图数据与选择状态。

`packages/workbench/src/runtime.ts` 的 `browserOnly` 由浏览器构建置为 true，隐藏桌面配置和 C/S 服务端入口。B/S 接口应新增独立适配，不应简单开启桌面控件。

聊天当前由 App.tsx 的本地 send 分支提供交互样例。接在线 AI 时将流式传输下沉到适配层，逐条消费事件，保留已完成结果，并处理取消、重连和错误；API Key 只放后端。根据实际同源代理/接口域名调整 apps/browser/index.html 的 connect-src，不要将密钥写入 VITE_*。

任务存储前缀为 `honeyagent.web.v1.`，与客户端隔离。多人正式业务需由 B/S 实现认证、持久化、权限与任务事件流。内置本地样例和推断不能冒充工具验证结果。

源码包由 Client 的 scripts/export-web.mjs 按白名单导出。可以将解压后的源码交给 AgentPlatformBrowser 的个人分支维护；本次导出不修改该仓库。

## 网络拓扑开发与维护职责

当前 C/S 产品及本参考实现保留网络拓扑、蜜点部署、归因分析三个页面，统一启动；该组织方式不限制 B/S 团队的产品设计。我们主要维护 features/topology/；其他模块保留现有展示与集成边界，交由对应团队。修改拓扑 UI 优先在 features/topology/ui/TopologyWorkspace.tsx 与 TopologyInspector.tsx 中完成；共享接口见 packages/workbench/src/workspace/contracts.ts。目录归属见 docs/workbench-structure.md。
