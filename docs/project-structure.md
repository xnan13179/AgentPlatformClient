# 客户端目录与依赖边界

本仓库负责 Electron 客户端和共享渲染界面。服务端实现属于 AgentPlatformServer，跨项目架构属于 AgentPlatformDoc。

```text
apps/
  desktop/
    main.cjs                  应用启动与依赖组装
    window/                   主窗口、安全策略和崩溃恢复
    ipc/                      受信来源检查与模型 IPC 路由
    services/                 凭据持久化、请求校验和流式协议
    preload.cjs               最小 renderer 桥接
  web/                        Electron 渲染器开发/构建入口
  browser/                    复用工作台的网页入口
packages/
  contracts/src/
    mission/                  节点、分析、蜜点、攻击和会话共享类型
    network.ts                网络数据契约
    execution.ts              执行数据契约
    server-run.ts             服务端运行契约
  domain/
    mission/
      inventory/              范围校验、合成资产与库存生成
      assessment/             合成体检候选结果
      deployment/             文件蜜点记录
      investigation/
        fixtures/             应用、远程接入、构建发布三个独立场景
        index.mjs             场景组装的公开入口
      execution/              阶段定义、操作组装、授权和推进规则
      projection/             历史图、最终摘要和本地对话上下文
    network/                  观测证据、图关系和手动证据复核
    deployment/               通用部署草案、模板和预检规则
    execution/                服务端分步执行计划规则
    *.mjs                     原公开路径的兼容导出
  api-client/src/             请求、运行命令与 SSE 传输
  workbench/src/
    platform/storage/         任务持久化与恢复适配器
    workspace/mission/
      MissionWorkspace.tsx    三栏和详细页面组装
      state/                  会话状态与侧栏尺寸交互
      model/
        graph/                分组分页、共享布局、来源分区、攻击投影与路由
        investigation.ts      溯源展示投影
        honey.ts              蜜点记录展示投影
        types.ts              共享契约的兼容导出
      ui/
        graph/                2D/3D 画布、设备造型和独立交互 hooks
        investigation/        事件链、行为链、工具、归因与浮窗
        honey/                蜜点配置与触发记录
        inspector/            右侧页面组装
        timeline/             执行时间轴与阶段确认
        chat/                 简洁对话、完整对话和底部输入
        logs/                 日志查询与显示
        analysis/             体检报告与分析视图
        shell/                会话栏、调整杆、删除对话框
        setup/                新建任务表单
        settings/             设置界面
        shared/               无业务依赖的通用界面交互
      styles/                 工作台共用的设计变量和外壳样式
      styles.css              样式组装入口，模块样式跟随各 ui 目录
    task/                     独立执行计划状态与进度投影
    features/topology/model/  库存摘要投影
    lib/                      共享空间计算与旧调用兼容入口
scripts/                      构建导出、安装与架构检查
tests/
  unit/domain/                领域规则与场景数据测试
  unit/workbench/             图投影、存储恢复和进度测试
  unit/platform/              安全桥接、凭据、协议和传输测试
  unit/architecture/          模块边界检查测试
  interaction/                Electron/网页完整工作台交互测试
```

## 依赖方向

- `contracts` 定义数据形状，不依赖领域实现或传输。
- `domain` 负责规则和合成场景，不依赖 React、存储或 API 客户端。
- `api-client` 只处理协议与传输，不调用领域实现。
- 工作台 `model` 是纯投影，不引用 React、状态、UI、存储或传输。
- 工作台 `state` 组合领域规则与平台适配器；平台适配器不反向引用工作台。
- 各 UI 模块通过对方的 `index.ts` 公开入口使用组件。模块内部的组件和 hooks 保持私有。
- `MissionWorkspace` 和 `Inspector` 负责页面组装，不实现攻击场景、图布局或持久化。
- Electron `main` 只组装窗口和 IPC；服务不反向引用窗口、IPC 或 Electron 全局对象。

`npm run check:architecture` 使用 AST 检查这些方向，同时检查未解析的本地导入；`npm test` 会先执行该检查。

## 扩展位置

增加攻击场景，在 `domain/mission/investigation/fixtures/` 新建独立工厂，并在该模块的 `index.mjs` 注册。返回完整来源/目的、事件顺序、工具、证据和归因缺口；只能引用任务范围内已经存在的内部节点。图总览通过 `investigationGraph` 合并明确的外部端点，共用资产不复制。事件保留所属链和颜色，点击事件按所属链打开浮窗。

2D/3D 使用同一 `createGraphScene` 投影和选择数据；相机拖动、缩放、搜索和分页的 React 状态独立放在 `ui/graph/state/`。调整布局算法修改 `model/graph/layout.mjs`，无需修改事件场景或页面组装。

任务存储沿用 `honeyagent.mission.v1`，没有改名或清空历史数据。旧公开模块路径和任务类型保留兼容导出，旧单链记录也可打开。恢复失败会保留原记录并停止自动覆盖。

客户端和网页入口共用工作台与 `contracts` 类型；新增 `incidents` 等字段兼容旧记录。对 AgentPlatformBrowser 的独立发布应通过双方约定的契约/包版本协调，不在本次重构中修改服务端实现。

## 验证

```powershell
npm test
npm run build
npm run test:desktop
npm run test:web
```

测试使用合成资产与事件，不执行真实扫描、部署或攻击工具。
