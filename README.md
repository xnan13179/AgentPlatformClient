# AgentPlatformClient

HoneyAgent Windows 客户端，当前开发版本 0.6.0。Electron + React + TypeScript，界面包含网络拓扑、蜜点部署、归因分析与独立任务。

## 启动与打包

安装 Node.js 24.20.0（自带 npm 11.19.0，与 CI 一致），然后在本仓库根目录执行：

```powershell
npm ci
npm run desktop
```

其他命令：

```powershell
npm run dev         # 浏览器预览 http://127.0.0.1:5181
npm test            # 领域与桌面桥接单元测试
npm run build       # TypeScript 检查和前端构建
npm run test:desktop # 构建后进行 Electron 隔离集成测试
npm run package:win # 生成 release/HoneyAgent-0.6.0-Windows.exe
```

首次安装需要下载 npm 依赖和 Electron；打包还可能下载 Windows 打包工具。安装包尚未签名。不要提交 node_modules、release、dist 或本机数据。


本仓库 `apps/web` 是桌面渲染界面的开发/构建入口，并不代表已迁移或接管 AgentPlatformBrowser。`packages/workbench` 为可提取的 React 界面模块；后续与 B/S 团队协商版本化共享包，避免长期人工复制。`contracts` 是当前原型接口快照，不是第二套服务端定义，正式合同应由 AgentPlatformServer 导出并统一版本。

## 架构约束：尽量降低与 UI 的耦合

长期协作以“尽量降低业务逻辑与 UI 的耦合”为基本要求。界面布局、2D/3D 展示和归因页面会继续调整，修改展示方式不应要求重写资产推导、部署校验或任务执行逻辑。

- `packages/domain` 承载纯业务规则，不依赖 React、DOM、Electron、localStorage 或 HTTP；输入、输出通过显式参数传递。
- `packages/contracts` 定义共享数据类型；UI 不成为服务端或业务层的数据定义来源。
- `packages/api-client` 负责服务端通信；模拟执行和真实执行应通过明确的适配边界接入，不能把网络请求或执行计时器散落在页面 JSX 中。
- `packages/workbench/src/features` 负责客户端功能状态与用例编排；React hooks 可以依赖领域规则，领域层不能反向依赖 hooks。
- 页面负责展示、收集输入、调用操作。拓扑与部署共用资产和选择上下文，2D/3D 共用同一份图数据；归因分析的展示修改不应影响前两者。
- 保留任务记录兼容性。领域规则用不启动界面的测试验证；页面切换和部署交互用桌面集成测试验证。

当前优先完善网络拓扑与蜜点部署。归因分析先保持现状，后续通过数据契约接入；逐步拆分现有 `App.tsx`，不要求一次重写全部界面。

## 目录结构

```text
apps/desktop/       Electron 主进程、preload、模型连接
apps/web/           渲染入口及 Vite 本地预览
packages/workbench/ React 界面与本机任务状态
packages/domain/    资产关系推导、部署规则、演示计划调度与校验
packages/contracts/客户端类型
packages/api-client/共享服务端 HTTP 适配器
contracts/          OpenAPI / JSON Schema 原型快照
tests/              单元测试、Electron 集成测试
docs/               客户端决策与迁移记录
```

## 实现范围

- 支持 2D/3D 拓扑切换、自动布局、观测关系推导、部署预览、攻击链回放。
- 支持自动/协作计划、暂停恢复、人工结果、复用结果和带原因跳过。
- 当前扫描、部署和研判仍为演示，未实现生产工具执行器。本地演示在客户端关闭后停止；提交到服务端的任务由独立 Worker 继续执行。
- 0.5.1 加入界面异常恢复，原始黑屏触发原因尚未确认，见 `docs/0.5.1-recovery.md`。

## 服务端持续任务

在相邻的 AgentPlatformServer 按 README 启动 API 和 Worker。客户端点击“服务端任务”，填写服务地址及开发令牌并连接，然后提交尚未开始的计划。面板支持暂停、继续、取消和人工补充结果，关闭面板不会停止事件同步。退出客户端后任务仍由服务端 Worker 推进；再次打开需重新填写令牌以恢复连接。

服务端模式的进度来自服务端快照，客户端不会再用本地定时器推进同一任务。断线时保留最后快照，重连后按事件序号补拉；“解除本机关联”和删除本地任务不会取消服务端运行。取消必须在已连接时执行并获得确认。

访问令牌只保存在内存中，服务地址、运行 ID 与最后状态保存在本机任务记录里。当前服务仅为单令牌开发模式，尚无用户权限隔离。旧版“计划存档”面板已由持续任务接口替代；旧本地任务仍可使用，旧存档 API 不再作为此客户端的联调入口。

端到端联调：先关闭占用 8000 端口的开发 API，在完成前端构建和 Server Python 依赖安装后运行 `npm run test:server`。测试自己启动并关闭隔离的 API、Worker、数据库和客户端。

## 协作

原型迁入分支：`feat/LiShiCheng-prototype`。保留仓库原始历史，不直接改写 main。功能通过分支和 PR 合入，提交前执行测试与构建。CI 在 Ubuntu 和 Windows 上执行 `npm ci`、`npm test`、`npm run build`；桌面交互集成测试在 Windows 本机执行。
