# AgentPlatformClient

TraceGrid Electron 客户端。当前 UI 为统一网络任务工作台：左侧任务会话、中间拓扑与日志、右侧节点详情和操作时间轴，底部紧凑对话输入栏。

## 启动

```powershell
npm ci
npm run dev
```

桌面渲染器开发地址为 http://127.0.0.1:5181/。桌面运行使用 `npm run desktop`；网页参考入口使用 `npm run dev:web`，默认端口 5182。请只启动一个占用对应端口的开发服务。

## 当前能力

新任务默认连接同级独立项目 AgentPlatformAgent：支持真实本机网络信息采集、指定私网/回环范围 TCP 检查、确定性暴露面体检和 Responses API 智能体证据解读。模型可通过只读工具查询任务证据，使用 Agent 私有配置中的实际模型中转站。启动方式、配置、边界与真实联调见 [本机 Agent 联调](docs/local-agent-integration.md)。

本地演示是独立可选入口，保留合成拓扑、蜜点和攻击链体验；真实任务不生成这些模拟结果。旧会话和真实任务绑定均保留，支持历史回放、恢复同步、暂停、继续和取消。当前真实体检仅覆盖暴露面规则，未执行漏洞验证、主机基线检查或实际蜜点部署。

## 验证与构建

```powershell
npm test
npm run build
npm run test:desktop
npm run test:web
npm run test:modules
npm run package:win
```

普通测试仅使用合成数据。服务端实现属于 AgentPlatformServer；跨项目合同和架构属于 AgentPlatformDoc。本机联调后台单独位于同级 AgentPlatformAgent，未来独立部署服务端仍由 AgentPlatformServer 承担。普通网页参考入口暂不提供 Electron 专用的本机桥接。目录职责、公开入口与依赖边界见 [项目结构](docs/project-structure.md) 和 [工作台结构](docs/workbench-structure.md)。