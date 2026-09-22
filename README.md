# AgentPlatformClient

HoneyAgent Windows 客户端，当前原型版本 0.5.1。Electron + React + TypeScript，界面包含网络拓扑、蜜点部署、归因分析与独立任务。

## 启动与打包

安装 Node.js 24 LTS，然后在本仓库根目录执行：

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
npm run package:win # 生成 release/HoneyAgent-0.5.1-Windows.exe
```

首次安装需要下载 npm 依赖和 Electron；打包还可能下载 Windows 打包工具。安装包尚未签名。不要提交 node_modules、release、dist 或本机数据。

## 四仓库边界

| 仓库 | 职责 |
| --- | --- |
| AgentPlatformClient | Windows 桌面壳、客户端界面、客户端 API 适配与测试 |
| AgentPlatformServer | 共用业务 API、身份权限、任务调度、工具执行与数据持久化 |
| AgentPlatformBrowser | B/S 产品入口与浏览器集成 |
| AgentPlatformDoc | 总体架构、需求、接口约定与团队协作规范 |

本仓库 `apps/web` 是桌面渲染界面的开发/构建入口，并不代表已迁移或接管 AgentPlatformBrowser。`packages/workbench` 为可提取的 React 界面模块；后续与 B/S 团队协商版本化共享包，避免长期人工复制。`contracts` 是当前原型接口快照，不是第二套服务端定义，正式合同应由 AgentPlatformServer 导出并统一版本。

## 目录

```text
apps/desktop/       Electron 主进程、preload、模型连接
apps/web/           渲染入口及 Vite 本地预览
packages/workbench/ React 界面与本机任务状态
packages/domain/    演示计划调度、结果校验
packages/contracts/客户端类型
packages/api-client/共享服务端 HTTP 适配器
contracts/          OpenAPI / JSON Schema 原型快照
tests/              单元测试、Electron 集成测试
docs/               客户端决策与迁移记录
```

## 实现范围

- 支持 2D/3D 拓扑切换、自动布局、观测关系推导、部署预览、攻击链回放。
- 支持自动/协作计划、暂停恢复、人工结果、复用结果和带原因跳过。
- 桌面端可配置硅基流动模型；密钥保留在主进程内存，不写源码。
- 执行计划可显式保存到兼容的开发 API；本仓库不包含服务端，请向服务端组获取地址及配置。
- 当前扫描、部署、研判与计划执行仍为演示，未实现生产执行器；关闭客户端后不会继续执行本地演示任务。
- 0.5.1 加入界面异常恢复，原始黑屏触发原因尚未确认，见 `docs/0.5.1-recovery.md`。

## 协作

原型迁入分支：`feat/LiShiCheng-prototype`。保留仓库原始历史，不直接改写 main。功能通过分支和 PR 合入，提交前执行测试与构建。CI 当前验证单元测试和前端构建；桌面集成测试在 Windows 本机执行。

不要提交 API Key、Token、环境文件、用户导入数据、真实日志或流量包。服务端配置和团队私有信息通过合适的渠道分发。
