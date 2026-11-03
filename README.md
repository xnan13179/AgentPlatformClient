# AgentPlatformClient · TraceGrid

TraceGrid 的 Electron 客户端，提供任务会话、2D/3D 网络拓扑、执行时间轴、日志、体检报告和智能体对话。真实采集与分析由独立的 [AgentPlatformAgent](../AgentPlatformAgent) 执行，客户端负责展示、交互和任务同步。

## 快速启动

需要 Node.js 22.12+；项目使用的 Node 版本见 [.nvmrc](.nvmrc)。在本仓库根目录执行：

```powershell
npm ci
npm run desktop
```

首次使用前，在另一个终端初始化并启动同级 Agent 项目：

```powershell
cd ..\AgentPlatformAgent
python -m venv .venv
.venv\Scripts\python.exe scripts\bootstrap.py
.venv\Scripts\python.exe -m tracegrid
```

初始化时输入中转站 API Key，或预先设置 `OPENAI_API_KEY`。已有私有配置会保留。默认连接 `127.0.0.1:8765`，Electron 主进程读取同级项目的 `.local/client.json`；模型密钥只保存在 Agent 端。自定义配置路径、SSH 转发与联调说明见 [本机 Agent 联调](docs/local-agent-integration.md)。

## 使用与结果说明

新任务默认选择 **Agent 部署主机的实际内网 CIDR**。确认范围和端口后，Agent 根据需求编排资源发现、服务识别和只读体检。输入单个 IP 只检查该主机；切换 Wi-Fi 后创建新任务会读取新网卡信息，已有任务的范围保持原值。

- 资源发现合并 ARP/邻居缓存、Nmap、ICMP、TCP、UDP 设备发现与 DNS 线索；大网段按批次处理，不用 Ping 结果筛掉其他发现方式。
- 中间默认展示最新拓扑，2D/3D 共用资产、选择和历史数据，支持搜索、分组、分页、缩放与拖动。
- 右侧查看节点来源、执行时序、分析与对话；底部保留日志和紧凑输入框，详细报告可展开查看。
- 对话支持 Markdown。扫描过程写入日志与时间轴，完成后给出汇总；用户聊天与任务证据分别保留。
- 工具不可用、操作不支持或没有适用目标时跳过并记录原因，继续后续检查。超时、跳过和未知项不算检查通过。
- 网络任务失败后可点击“重试失败步骤”，沿用原任务和已有证据，跳过已完成步骤；重开客户端会核对已保存的失败状态。

“部分完成”表示仍有超时、工具缺失或其他覆盖缺口，即使所有流程步骤均已处理。开放端口不等于漏洞验证，邻居缓存和 DNS 名称不保证设备当前在线。拓扑连线、蜜点和攻击链只展示有输入记录的内容；真实任务不会自动补入模拟攻击。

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

普通测试使用合成采集和模型回复，不扫描真实网络。`npm run smoke:agent` 是单独的真实联调入口，需要运行 Agent，并会执行本机采集及配置的模型分析。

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

目录依赖见 [项目结构](docs/project-structure.md) 与 [工作台结构](docs/workbench-structure.md)。本仓库不承载后台实现；本机 Agent 位于 AgentPlatformAgent，独立服务端属于 AgentPlatformServer，跨项目架构属于 AgentPlatformDoc。

`node_modules/`、构建产物、`.local/` 测试产物及私有配置由 `.gitignore` 排除。不要将 API Key、通信令牌、真实任务数据或二进制文件提交到 Git。
