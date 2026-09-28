# AgentPlatformClient

## 独立 Windows 执行节点

连接“服务端任务”后，展开“执行节点 · 独立 Windows Agent”，创建接入身份，在目标机器运行相邻 Server 仓库构建的 Go Agent。面板显示机器名、在线状态、授权范围和最近心跳，可撤销身份。接入码只在面板内暂存，关闭后清除；持久 Agent 凭据仅由目标机器的 Windows 系统加密保存。

选择在线节点并预检后，可下发“网卡 → 路由 → 邻居缓存”采集任务，复用现有拓扑、分步进度、报告和单步重试。采集位置是选中的 Agent 机器，不是桌面 UI 或 API 所在机器。操作说明见相邻 Server 的 `agent/README.md`，本机开发验收仍可使用回环地址，跨机器需要可信 HTTPS。

`npm run test:agent` 使用合成网络记录验收注册 UI、机器预检、任务控制、API/客户端重启、失败重试与身份撤销；先安装相邻 Server 的 Python 依赖、构建客户端并释放 8000 端口。真实部署能力尚未接入。

HoneyAgent Windows 客户端，当前开发版本 0.7.0。Electron + React + TypeScript，界面包含网络拓扑、蜜点部署、归因分析与独立任务。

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
npm run package:win # 生成 release/HoneyAgent-0.7.0-Windows.exe
```

首次安装需要下载 npm 依赖和 Electron；打包还可能下载 Windows 打包工具。安装包尚未签名。不要提交 node_modules、release、dist 或本机数据。


本仓库 `apps/web` 是桌面渲染界面的开发/构建入口，并不代表已迁移或接管 AgentPlatformBrowser。`packages/workbench` 为可提取的 React 界面模块；后续与 B/S 团队协商版本化共享包，避免长期人工复制。`contracts` 是当前原型接口快照，不是第二套服务端定义，正式合同应由 AgentPlatformServer 导出并统一版本。

## 设置与模型密钥

左下角“设置 → AI 聊天”配置硅基流动模型。模型 ID 必须使用供应商返回的完整 ID，例如 `Qwen/Qwen3-8B`；可先填写密钥，再点“连接测试 / 模型列表”获取账号的模型列表，选择后保存。

Windows 客户端默认勾选“记住配置”，通过 Electron `safeStorage` 使用系统加密保存到本机用户数据目录，重启自动恢复。设置页只返回配置状态和模型名，不回显密钥，也不写入聊天记录或 localStorage。取消勾选并保存后改为仅本次会话使用，同时移除原有持久配置；“清除已保存配置”可删除保存内容。系统加密不可用时不会退回明文文件。

如果已经填写相邻 Server 仓库的 `.env`，点击“从 .env 导入聊天配置”并选择该文件即可，不必再复制密钥。文件读取和解密都在 Electron 主进程完成。导入只复制模型配置，不修改源文件或远端服务。

服务端批次分析由 API / Worker 的 `.env` 配置，详见 Server README 和设置页“后台分析配置”。服务端访问令牌与模型密钥不同，当前仍在“服务端任务”中填写、仅保留在内存。仓库不包含用户的 `.env`、本机加密文件或真实密钥。

构建后运行 `npm run test:settings`，使用三个独立客户端进程验证保存、重启恢复、导入、清除和仅会话模式；只使用合成密钥，不访问模型服务。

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
- 本地扫描、部署和研判仍为演示；服务端另支持经过范围预检的 TCP 连接采集，尚无生产 Agent 或漏洞检测执行器。本地演示在客户端关闭后停止；提交到服务端的任务由独立 Worker 继续执行。
- 0.5.1 加入界面异常恢复，原始黑屏触发原因尚未确认，见 `docs/0.5.1-recovery.md`。

## Windows 本机采集与拓扑布局

拓扑的四项统计已移到画布下方，缩短顶部留白；小窗口保留画布最小高度，可在工作区滚动查看底部信息。2D/3D 和逐个发现效果保留，部署编辑页维持原有布局。

在“服务端任务”连接后，可以新建“Windows 本机网络采集”：预检保存范围与机器名称，确认后读取 Worker 本机的网卡、路由和邻居缓存，逐步保存并显示。API 与 Worker 必须同机运行在 Windows，Server 需配置授权白名单；不会采集客户端所在的另一台机器，也不主动探测填写的地址。失败步骤可单独重试，原有数据保留。

该入口始终采集 Worker 本机；如需选择另一台机器，请使用上方独立 Agent 入口。详情与数据边界见相邻 Doc 仓库 `milestones/windows-local-inventory.md`。构建后 `npm run test:inventory` 用合成表项验收布局和任务流程，要求 8000 端口空闲。

## 服务端持续任务

0.7.0 新增“真实 TCP 采集”：服务端先配置授权网段白名单，客户端填写 IP/CIDR 与少量端口，预检后确认启动。结果按处理台数更新拓扑；超时和未执行步骤分别显示，报告可在执行中导出。可选逐批硅基流动分析，需明确允许发送观测并在服务端配置模型环境变量。Electron 聊天配置不自动转交服务端。

`npm run test:collection` 使用专用替身 Worker 验收该流程，不探测真实网络。运行前释放 8000 端口。

在相邻的 AgentPlatformServer 按 README 启动 API 和 Worker。客户端点击“服务端任务”，填写服务地址及开发令牌并连接，然后提交尚未开始的计划。面板支持暂停、继续、取消和人工补充结果，关闭面板不会停止事件同步。退出客户端后任务仍由服务端 Worker 推进；再次打开需重新填写令牌以恢复连接。

服务端模式的进度来自服务端快照，客户端不会再用本地定时器推进同一任务。断线时保留最后快照，重连后按事件序号补拉；“解除本机关联”和删除本地任务不会取消服务端运行。取消必须在已连接时执行并获得确认。

访问令牌只保存在内存中，服务地址、运行 ID 与最后状态保存在本机任务记录里。当前服务仅为单令牌开发模式，尚无用户权限隔离。旧版“计划存档”面板已由持续任务接口替代；旧本地任务仍可使用，旧存档 API 不再作为此客户端的联调入口。

端到端联调：先关闭占用 8000 端口的开发 API，在完成前端构建和 Server Python 依赖安装后运行 `npm run test:server`。测试自己启动并关闭隔离的 API、Worker、数据库和客户端。

## 协作

### 分批拓扑观测

新增“手动补充资产 / 连接证据”表单和导入预览。文件与表单都先预览、后确认保存；支持邻居、ARP、FDB、通信证据，展示缺口和引用。ARP 单独不连线，FDB 仅推测可达；跨 VLAN、时间或地址冲突不强行关联。推导规则在 `packages/domain/connection-evidence.mjs`，UI 不承担推导。操作与边界见相邻 Doc 仓库 `milestones/connection-evidence.md`。

启动最新的服务端 API 和 Worker，在客户端“服务端任务”连接并提交计划，然后在“分批观测”下载格式、填写来源和观测内容、导入 JSON。资产 IP 必须属于该计划范围。每批先保存，画布收到数据后立即更新；规则分析在 Worker 中独立执行。失败时可点击“仅重试本批分析”，已保存拓扑不丢失。网络响应不确定时使用原请求重试。

主画布可展开“观测进度”查看每批校验、保存和分析结果。当前支持资产字段补充、LLDP/CDP 邻居证据和通信证据；缺少端点的连线等待后续批次补齐，2D/3D 共用结果。手动导入本身不执行网络扫描；批次是否调用模型取决于该运行创建时的分析设置。既有 AI 聊天仍单独配置和使用。

服务端 `examples/observations` 提供三批合成数据，可按文件顺序导入默认样例范围的运行进行演示。Windows EXE 需重新打包才包含本次修改，开发时使用 `npm run desktop`。

### 分支与检查

原型迁入分支：`feat/LiShiCheng-prototype`。保留仓库原始历史，不直接改写 main。功能通过分支和 PR 合入，提交前执行测试与构建。CI 在 Ubuntu 和 Windows 上执行 `npm ci`、`npm test`、`npm run build`、`npm run build:web`、`npm run check:modules`；桌面交互集成测试在 Windows 本机执行。

## 网页版参考实现（非 B/S 正式方案）

**本团队负责 C/S 客户端。网页版仅供参考，具体产品形式、UI、技术方案、功能与部署方式由 B/S 团队决定，可复用、调整或不采用。**

当前参考实现使用 apps/browser 入口，共享领域规则与 UI，不依赖 Electron。运行 npm run dev:web / npm run build:web；使用 npm run export:web -- <新输出目录> 导出带锁文件的纯前端源码。说明见 [网页版参考说明](apps/browser/README.md)。导出不修改 AgentPlatformBrowser 仓库。业务接口由 B/S 团队适配，继续保持 UI、领域规则和传输层分离。

## 页面模块拆分：网络拓扑主责，平台统一运行

尽量降低与 UI 的耦合：网络拓扑、蜜点部署和归因分析分别维护工作区、详情与模块状态，公共框架组装共享任务和界面。我们主要负责网络拓扑开发和维护，另外两个模块保留现有 UI 与接入边界，交给对应团队。**这是代码职责拆分，不拆产品，也不单独运行拓扑。**

- Windows 客户端：`npm run desktop`，始终包含三个页面。
- 网页开发：`npm run dev:web`，始终包含三个页面。
- 网页预览：`npm run build:web` 后运行 `npm run preview:web`。
- `npm run check:modules` 和 `npm run test:modules` 仅用于内部依赖边界测试，产物在忽略目录 `.local/module-check/`，不作为产品交付或预览入口。
- 目录、契约、旧数据兼容与验收见 [工作区模块边界](docs/workspace-modules.md)。

## 多人协作与改动隔离

尽量降低与 UI 的耦合：网络拓扑、蜜点部署、归因分析分别维护自己的模块，产品仍是一个应用、三个页面。日常功能修改优先限制在对应的 `packages/workbench/src/features/<模块>/` 目录；领域推导、传输和数据契约不依赖页面实现。

- `npm run check:architecture`：检查跨模块引用、公共层反向依赖、模块 CSS 作用域；`npm test` 和 CI 自动执行。
- 模块样式放各自 `styles.css`，以 `[data-feature="topology|deployment|analysis"]` 为范围；不直接修改公共样式来实现单页效果。
- 公共画布、任务存储、`workspace/contracts.ts`、领域与传输接口的修改，必须在 PR 中列出影响范围、兼容性和回归结果。模板位于 `.github/pull_request_template.md`。
- CI 同时检查完整应用与内部模块边界，并新增 Windows 的三组界面回归。内部边界测试不是独立拓扑产品。
- 当前不配置 CODEOWNERS，不修改 main 保护规则；审核人与合并策略由团队决定。自动检查降低误改风险，不等于所有共享改动天然兼容。

详见 [工作区模块边界](docs/workspace-modules.md) 与 [2026-09-27 协作隔离变更记录](docs/changes/2026-09-27-collaboration-guards.md)。

## 新建拓扑任务

拓扑页的“新建拓扑任务”统一配置当前独立任务的数据来源：

1. **导入已有数据**：选择 JSON → 校验与预览资产/关系 → 确认后更新拓扑。不需要连接服务端。
2. **在线采集**：选择执行位置、获取内容 → 连接服务端 → 填参数 → 预检范围和能力 → 确认启动。
   - Worker：指定目标 TCP 端口探测，或 Worker 本机 Windows 网卡/路由/邻居采集。
   - Windows Agent：选择已接入机器，读取该机器的网络表项；当前不支持 Agent TCP 扫描。

TCP 超时可设置为 0.2–2 秒；目标、端口、超时或模型选项变化会清除旧预检确认。服务端白名单、最多 64 个目标/8 个端口等原有限制仍有效。

已有运行的任务继续通过“服务端任务”查看进度、暂停、继续、取消、重试；开启另一轮独立采集前，从左侧新建任务。原兼容入口收在“高级任务与节点管理”中。回放已有节点不发起真实扫描。

本轮仅调整 Client 操作流程，未修改 Server 协议或执行器。网页参考入口仅开放本地文件导入，B/S 正式方案仍由其团队决定。详见 [统一入口变更记录](docs/changes/2026-09-28-topology-task-setup.md)。
