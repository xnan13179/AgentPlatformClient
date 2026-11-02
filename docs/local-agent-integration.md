# 本机 Agent 联调

独立后台项目为同级 `AgentPlatformAgent`，Python 虚拟环境 `.venv` 已隔离。本仓库只实现 Electron 安全桥接、v1 契约、远程任务状态和展示适配，不包含后端实现。

## 启动与使用

```powershell
cd D:\Desktop\Tanprojects\AgentPlatformAgent
.venv\Scripts\python.exe -m tracegrid
```

另一个终端中：

```powershell
cd D:\Desktop\Tanprojects\AgentPlatformClient
npm run desktop
```

新任务默认使用本机 Agent。点「检查连接」确认服务在线，再选择：

- 读取本机网络信息：只登记属于输入范围的本机 IPv4 地址；默认 `127.0.0.1`，不扫描其他机器。
- 指定范围 TCP 检查：填写私网/回环 IPv4 主机或最多 /24 网段、端口，确认范围后运行。
- Agent 分析：新任务默认将证据交给已配置的中转站直接分析；无需额外勾选，对话也可直接提问。旧任务同样可在对话中继续分析。

任务实际经过 `Electron IPC → Python 回环服务 → 采集工具 → 证据存储 → 规则分析 → Responses 智能体`。界面每秒读取带 revision 的快照；历史拓扑沿用真实操作流，不因新事件强制退出历史查看。模型未配置或连接失败时保留采集与规则结果。

模型地址与凭据留在 Agent 的 `.local/settings.json`。客户端主进程只读取 `.local/client.json` 中的回环地址和服务令牌；不读取模型密钥，不向渲染进程暴露令牌。首次配置后，改模型设置需重启 Python 服务。自定义项目位置可设置 `TRACEGRID_AGENT_PROFILE` 指向 client.json。

## 模块边界

| 模块 | 职责 |
| --- | --- |
| `apps/desktop/services/local-agent.cjs` | 读取本机通信配置、固定回环请求、超时和错误 |
| `apps/desktop/ipc/agent-handlers.cjs` | 验证主窗口来源，提供五个限定方法 |
| `packages/contracts/src/local-agent.ts` | v1 请求、快照、服务状态与桥接类型 |
| `packages/domain/mission/projection/remote.mjs` | 无副作用的任务快照到工作台记录投影 |
| `platform/agent/local-agent.ts` | 渲染层桥接适配，不依赖具体工作台 |
| `state/useAgentRuns.ts` | 轮询、任务命令、真实 AI 提问 |
| `state/useMission.ts` | 组装本地演示和真实任务，真实记录不经过模拟定时器 |

独立 Browser 项目如需接入，应实现同一 `LocalAgentPort` 契约，通过受控后台代理接入；本版普通网页没有 Electron IPC，不直接连接携带本机令牌的服务。旧运行 API 与契约保留兼容，不把新本机协议冒充原服务端协议。

## 能力与限制

当前包含只读主机基线检查和确定性暴露面规则；尚未完成全面补丁、账号及配置基线、服务指纹与漏洞验证。开放端口只证明连接结果，不证明服务身份或漏洞。无证据时不画交换机关系、攻击链、蜜点；不把 TCP 超时解释成主机不存在。

服务重启保留证据并暂停任务。客户端重开保留已保存的 runId 与快照，重新同步未结束任务。取消保留证据；模型失败显示部分完成。恢复错误不删除历史记录。

## 验证

普通单元和 UI 回归使用合成替身，不访问用户模型或扫描网络。

`npm run build && npm run test:agent-ui` 验证默认分析请求、旧任务直接聊天、体检概况、模型解读及证据展开，使用独立的合成 HTTP 替身与客户端档案。

手工触发真实联调（需已运行 Python 服务）：

```powershell
npm run build
npm run smoke:agent
```

默认任务已包含真实模型分析。若还需验证聊天请求：

```powershell
$env:TRACEGRID_LIVE_AI = '1'
npm run smoke:agent
Remove-Item Env:TRACEGRID_LIVE_AI
```

该 smoke 明确执行真实本机回环信息采集，并默认发送任务证据到配置中转站，可能消耗 API 额度。不扫描私网、部署工具或验证漏洞。联调使用独立客户端测试档案，不修改正常用户会话。
