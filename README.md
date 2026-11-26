# AgentPlatformClient · TraceGrid

TraceGrid 的 Electron 客户端，提供任务会话、2D/3D 网络拓扑、执行时间轴、日志、体检报告和智能体对话。通过独立 [AgentPlatformServer](https://github.com/xnan13179/AgentPlatformServer/tree/featureLou) 控制中心编排任务与分析证据；各地点的 [AgentPlatformAgent](https://github.com/xnan13179/AgentPlatformAgent/tree/featureLou) 负责实际采集。客户端负责展示、交互和任务同步。

网络任务区分实际响应资源与未证实在线的地址。2D/3D 图谱按实际来源显示“缓存地址记录”“名称解析记录”等分组，并单独说明已探测未响应、探测受限或缺少探测记录。缓存或名称记录不能证明设备本次在线，历史任务缺少的复核证据也不会自动补造。

体检报告顶部展示全部资产的检查总览与可点击风险统计，下方分别展示筛选后的资产列表和选中主机详情。两个区域独立滚动，切换资产后详情回到顶部；侧栏与展开视图使用同一份全任务统计。全任务 AI 解读在独立的“整体分析”页签展示。最终 AI 分析失败时显示“AI 总结待重试”及具体原因，保留采集结果。


## 资产画像与问题报告

体检关注资产实际存在的问题，不仅是 CVE。报告优先展示“问题、实际依据、可能影响、处理建议”，包括弱协议、配置、证书和信息暴露；保留直接展开的“端口分析”，与“问题与漏洞分析”分别展示；端口暴露复核项计入风险统计，但不当作已确认漏洞。

- 全网统计为优先处理问题数、具体问题数和涉及资产数；三个统计卡可点击筛选对应资产，再次点击取消筛选；总资产数可恢复全部。“整体分析”页签按问题归并，可点击 IP 切换资产。
- 资产画像展示设备类型、型号、产品/版本、系统声明及识别可信状态。2D/3D 共用画像，打印机、摄像头、NAS、终端、网关、电脑主机和缓存地址使用对应图标。Desktop 等名称归为主机，无法细分的已响应资产默认显示电脑主机，保留原始识别可信状态。
- 具体检测记录可展开，查看证据引用、检测模板与版本；不在主卡片堆放长标识串。
- 新字段来自新版 Agent 和 Server。旧任务缺少画像或专项检查时仍可查看，不补造新结果。模型分析不会代替真实检查。

更新三个项目后，按 Agent README 重建 Nuclei SDK，再运行本项目 `npm run build`。没有 Greenbone、Docker 或新客户端依赖。

## 合入 Browser 的界面改进

已将 `AgentPlatformBrowser/feat/yunfan` 的现用任务台改动移植到 `feature/louhaonan_updateUI`：分组内翻页和分组切换、较紧凑的拓扑布局、节点服务卡片、服务用途标签及名称清理。工具栏“分组总览”切换分组展示；原有“扩大拓扑”仍单独控制全屏。端口推定仍保留标记，已有明确型号的打印机不因缺少名称被改为主机。

桌面端继续使用 Electron 通信桥和原有连接设置，完整任务日志仍保存在当前本机记录中。未移入网页专用代理、旧的独立扫描服务和演示页面；界面不再依赖这些模块。空日志的历史任务会向中心补取已有结果，不重新扫描。

## 获取代码与部署准备

当前客户端部署分支为 `feature/louhaonan_updateUI`；中心和采集端均为各自仓库的 `featureLou`。准备 Git、Node.js 22.12+（项目开发版本见 [.nvmrc](.nvmrc)），并允许 npm 下载依赖及 Electron 运行时。

```powershell
git clone --branch feature/louhaonan_updateUI https://github.com/xnan13179/AgentPlatformClient.git
cd AgentPlatformClient
```

## Windows 本地部署

同机测试时，将三个仓库放在同级目录。先按 [Server README](https://github.com/xnan13179/AgentPlatformServer/blob/featureLou/README.md) 初始化中心与 Agent 身份，再按 [Agent README](https://github.com/xnan13179/AgentPlatformAgent/blob/featureLou/README.md) 准备采集环境；分别启动 Server、Agent。

在 Client 根目录执行：

```powershell
npm ci
npm run build
npm start
```

首次安装会下载 Electron；构建生成 `dist/`，`npm start` 使用该构建启动桌面窗口。日常开发也可用 `npm run desktop` 一次完成构建和启动。客户端默认读取同级 Server 的 `.local/client.json`，也可以直接在“设置 → 控制中心”填写服务地址与初始化生成的客户端访问令牌。

启动后点击“新任务 → 检查连接”，确认中心模型已配置、采集 Agent 在线且默认 IP/网段正确，再提交检查需求。全新环境没有历史任务属于正常状态。三项目完整初始化命令见 [安装说明](https://github.com/xnan13179/AgentPlatformServer/blob/featureLou/docs/fresh-install.md)。

## 连接远程中心

由中心管理员交付初始化生成的 `.local/client.json`，将其保存为客户端机器的私有文件，例如 `C:\TraceGrid\private\client.json`。文件中的地址必须是实际中心的 HTTPS 域名，令牌必须由该中心生成；Agent 的 `worker.json` 不能用于客户端连接。

在运行客户端的同一 PowerShell 终端指定配置：

```powershell
$env:TRACEGRID_SERVER_PROFILE = 'C:\TraceGrid\private\client.json'
npm start
```

也可在设置中填写中心地址与访问令牌，先检查连接，成功后保存并切换连接；设置保存的连接优先于文件，令牌通过操作系统凭据存储加密。远程连接要求正常的 HTTPS 证书及可达的中心 `443` 端口；采集 Agent 也连接同一中心，不要求客户端直接访问各个内网。旧 `TRACEGRID_AGENT_PROFILE` 保留用于旧版联调。

“设置 → 智能体模型”支持配置中转站 Responses 基础地址（例如 `https://provider.example/v1`，不加 `/responses`）、模型名称、推理强度、API Key，先检查当前填写配置的连接、工具调用与文字答复，再保存生效。密钥保存到中心，接口不回传密钥；留空保持原值，也可显式清除。保存立即生效，优先于原中心环境变量。凭据由部署者填写，不需要上传 GitHub 或共享开发机 `.local`。

## Windows 便携版交付

在具备 Node.js 的 Windows 构建机执行：

```powershell
npm ci
npm run package:win
```

产物位于 `release/`，当前版本文件名为 `TraceGrid-0.7.0-Windows.exe`。交付便携程序和中心单独生成的客户端配置，目标电脑不需要 Node.js、Python 或 Agent 源码。

便携版使用独立配置路径，不依赖源码目录的相对布局，例如：

```powershell
$env:TRACEGRID_SERVER_PROFILE = 'C:\TraceGrid\private\client.json'
& 'C:\TraceGrid\TraceGrid-0.7.0-Windows.exe'
```

实际文件名随项目版本变化。可用启动脚本设置上述环境变量，确保直接分发的客户端也能找到自己的中心配置。私有连接文件不应打进公开程序包或提交 Git。

## Linux 环境说明

中心和采集 Agent 支持在无桌面的 Linux 上作为服务部署，启动步骤分别见其 README。客户端是 Electron 桌面应用，Linux 源码运行需要图形桌面、Node.js 和 Electron 所需系统库；不在无桌面服务器上启动客户端。

Linux 桌面环境可在 Client 根目录执行：

```bash
npm ci
npm run build
TRACEGRID_SERVER_PROFILE=/home/your-user/.config/tracegrid/client.json npm start
```

将上例配置路径替换为中心交付文件的绝对路径。当前仓库提供的是 Windows x64 便携版打包脚本，尚未提供 Linux 安装包或完成全部 Linux 桌面环境验收。`npm run dev:web` 是网页参考入口，尚不能替代具备中心通信桥接的 Electron 客户端。

## 更新与排查

更新前保留私有配置与已有任务。拉取对应分支的新代码后，客户端重新执行 `npm ci`、`npm run build` 并重启；中心和 Agent 分别重启自己的服务。不要复制旧机器的 `node_modules` 或跨平台虚拟环境。

| 现象 | 检查项 |
| --- | --- |
| 未找到控制中心配置 | 在设置中填写地址与客户端访问令牌，或使用中心初始化生成的连接文件 |
| 中心连接失败 | Server 是否运行，配置地址、HTTPS 证书及网络是否正确 |
| 没有在线 Agent | Agent 身份是否在中心登记，采集进程是否连接同一中心 |
| 模型未配置或决策失败 | 在设置中检查模型连接成功后保存，然后继续已暂停任务 |
| 工具被跳过 | 在采集机执行 `scripts/check_tools.py`，确认构建与权限状态；客户端不安装扫描器 |

## 使用与结果说明

新任务页只保留连接检查、采集 Agent、采集方式、默认 IP/网段和检查需求。多选 Agent 时，中心分别使用各点的默认 IP 或网段生成独立任务；离线地点排队等待，其他地点继续。连接后恢复中心保存的任务；服务端已删除的任务会从客户端缓存中清除，中心离线时保留本机历史。

任务列表中的删除会同步删除服务端任务、证据、对话和任务记忆，服务端确认后才移除客户端记录。未完成的采集会收到停止指令；删除失败会在确认框内显示原因。此功能需更新并重启 Client 和 Server，采集端沿用现有取消协议。

任务名使用实际目标网段或 Agent 主机 IP。执行时序中的“查看证据”在当前步骤下方展开并可关闭，显示工具观测、探测方式与检查局限；内部追溯编号保留在数据中。需要回看旧拓扑时，可在说明栏单独选择“查看此刻拓扑”。

新任务默认选择 **所选采集 Agent 部署主机的实际内网 CIDR**；也可切换为默认 IP，仅检查该主机。端口、发现协议和工具策略不在表单中逐项配置，由中心默认策略和智能体编排。其他明确目标可通过对话提出。切换 Wi-Fi 后点击“检查连接”读取新网卡信息，已有任务的范围保持原值。

网段来自 Agent 的 OS 网卡与路由上报，经中心转给客户端，不依赖固定允许列表。切换 Wi-Fi/热点后点击“检查连接”，等待 Agent 网络报告更新再选择新网段；中心范围不匹配或网卡未上报时会显示具体原因。任务派发后 Agent 还会在执行前核对当前网络。

- 资源发现合并 ARP/邻居缓存、Nmap、ICMP、TCP、UDP 设备发现与 DNS 线索；大网段按批次处理，不用 Ping 结果筛掉其他发现方式。
- 中间默认展示最新拓扑，2D/3D 共用资产、选择和历史数据，支持搜索、分组、分页、缩放与拖动。
- 右侧查看节点来源、执行时序、分析与对话；底部保留日志和紧凑输入框，详细报告可展开查看。
- 对话支持 Markdown。扫描过程写入日志与时间轴，完成后给出汇总；用户聊天与任务证据分别保留。
- 可直接在对话中要求发现指定内网资源、执行本机诊断或进行安全体检。Agent 编排的后台任务自动加入左侧列表，并持续更新拓扑和报告；原对话保留。执行范围来自用户需求或已确认任务，界面选中资产仅作为分析上下文。无关问题由 Agent 拒答。
- 工具不可用、操作不支持或没有适用目标时跳过并记录原因，继续后续检查。超时、跳过和未知项不算检查通过。
- 网络任务失败后可点击“重试失败步骤”，沿用原任务和已有证据，跳过已完成步骤；重开客户端会核对已保存的失败状态。

“部分完成”表示仍有超时、工具缺失或其他覆盖缺口，即使所有流程步骤均已处理。开放端口不等于漏洞验证，邻居缓存和 DNS 名称不保证设备当前在线。拓扑连线、蜜点和攻击链只展示有输入记录的内容；真实任务不会自动补入模拟攻击。

智能体决策运行在控制中心，采集端负责调用工具。网络与主机体检都采用“AI 拆解 → AI 选工具 → 实际执行 → 回传证据 → AI 再决策 → AI 分析结果”的闭环。模型不可用时暂停，修复后继续，不自动回退固定扫描。网络发现后及每项服务结果回传后，AI 可调整尚未执行的检查；时间轴保留公开执行依据。内置能力与记忆范围见 [智能体架构](https://github.com/xnan13179/AgentPlatformServer/blob/featureLou/docs/agent-architecture.md)，目前无需单独启动 MCP 服务。

拓扑分别计数实际响应资源、未确认线索及旧记录中的观测资源，采集视点不计入资源。任务结束后仍可能存在只有缓存或名称的线索，表示本轮没有取得在线证据；不会强制把它们变为在线，也不表示任务仍等待确认。“发现覆盖”可展开查看各发现路径的实际记录，便于比较不同机器、权限、网卡和工具环境。

产品已移除模拟任务入口。旧模拟会话从列表隔离归档，真实任务与用户聊天保留；合成资产和多来源攻击场景仅存放在 `tests/fixtures/`，用于界面回归，不进入产品构建。

## 开发与验证

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | Electron 渲染器开发入口，默认端口 5181 |
| `npm run desktop` | 构建并启动 Electron |
| `npm test` | 架构边界、领域规则、传输和存储回归 |
| `npm run build` | 类型检查和桌面渲染器构建 |
| `npm run test:desktop` | Windows 桌面交互回归 |
| `npm run test:agent-ui` | 合成 Agent 接口、Markdown、报告和失败重试回归 |
| `npm run test:web` | 网页参考入口构建与交互回归 |
| `npm run test:modules` | 共享模块构建与拓扑回归 |
| `npm run package:win` | 构建 Windows 便携客户端 |

普通测试使用合成采集和模型回复，不扫描真实网络。`npm run smoke:agent` 是单独的真实联调入口，需要中心和至少一个在线采集 Agent，会在默认选中采集点执行本机体检和已配置模型分析，不扫描网段；`TRACEGRID_LIVE_AI=1` 时额外验证一次证据对话。

`npm run dev:web` 启动端口 5182 的网页参考入口，复用共享界面。普通浏览器没有 Electron 本机桥接，不能直接使用本机 Agent 通信；详情见 [网页入口](apps/browser/README.md)。

## 目录与职责

```text
apps/desktop/              Electron 主进程、窗口、IPC 与私有通信
apps/web/                  Electron 渲染器开发与构建入口
apps/browser/              网页参考入口
packages/contracts/        任务、资产、体检与 Agent 接口契约
packages/domain/           纯领域规则和证据投影
packages/api-client/       服务端协议与传输
packages/workbench/        共享界面、状态、图谱与平台适配
contracts/                 API 与执行计划规范
docs/                     联调、架构、迁移和使用说明
scripts/                   构建、导出与架构检查
tests/                     单元、交互与合成场景回归
```

目录依赖见 [项目结构](docs/project-structure.md) 与 [工作台结构](docs/workbench-structure.md)。本仓库不承载后台实现；控制中心位于 AgentPlatformServer，采集执行端位于 AgentPlatformAgent。三者使用版本化协议通信，支持分机器部署。跨项目职责与部署关系见 [智能体架构](https://github.com/xnan13179/AgentPlatformServer/blob/featureLou/docs/agent-architecture.md)。

`node_modules/`、构建产物、`.local/` 测试产物及私有配置由 `.gitignore` 排除。不要将 API Key、通信令牌、真实任务数据或二进制文件提交到 Git。

设置中的连接检查不会写入配置。修改地址、令牌、模型、推理强度或密钥后需重新检查；验证 5 分钟内有效，保存阶段也会验证。显式清除模型密钥会停用模型，无需连接检查。分析页的主机列表与选中详情独立滚动；发现覆盖只展示紧凑表格。对话失败显示具体的模型连接原因，已有采集证据和任务记录保留。
