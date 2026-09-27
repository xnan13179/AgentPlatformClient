# 工作区模块边界

当前主责是网络拓扑开发和维护，但产品保持一个平台、三个页面统一运行。蜜点部署和归因分析作为可选展示模块保留，不在本次实现真实部署、攻击事件关联或归因引擎。

## 目录与职责

- `packages/workbench/src/App.tsx`：任务级组装、共享执行计划与聊天会话、服务端绑定、导航和通知。不得重新加入部署草稿或攻击事件的业务判断。
- `features/topology/TopologyWorkspace.tsx`：拓扑工作区布局、指标和观测数据说明。
- `features/topology/TopologyInspector.tsx`：资产、连接证据详情；可选动作由组装层注入。
- `features/topology/useTopology.ts`：任务隔离的资产快照、选中节点、布局、筛选及增量展示。领域推导仍在 `packages/domain`。
- `features/topology/useModule.tsx`：模块界面槽位与 AI 上下文/动作适配；`report.ts` 构造拓扑报告。
- `features/deployment/`：部署草稿、模板、预检、模拟实例及其 UI，独立维护。
- `features/attribution/`：演示事件、回放状态、攻击链和证据 UI，独立维护。
- `workspace/`：共享画布、聊天展示、详情通用组件与模块契约。

**尽量降低与 UI 的耦合**：业务规则放 domain，传输放 api-client；组件消费契约，不根据 CSS 类名/页面结构决定业务。修改布局不应改变网络推导。2D/3D 共用同一份图数据与选中资产。

## 依赖方向

`App → 模块契约 / topology / 扩展组装入口`

`模块 → 共享组件 / 领域规则 / 数据契约`

`2D/3D 画布 → 网络数据 + GraphDecorations（可选标记数据）`

画布不再导入部署规则或模板仓库。是否可部署、接受哪些拖放类型、哪些节点推荐，由部署模块计算并通过标记数据传入。没有该模块时，拓扑照常工作。

`workspace/extensions.ts` 是可选模块的唯一组装入口；它调用固定的 React hooks，不能在运行时根据按钮或页面切换条件增减 hook。只有内部 `module-check` 测试构建通过 Vite alias 替换为 `noExtensions.ts`，用于验证依赖边界；正常开发、预览、打包始终加载全部模块。

## 模块接入契约

每个模块提供：工作区、右侧详情、标题与可选左侧/顶部内容；独立详情标签状态；assistant 上下文、建议和可匹配动作；可选命令、报告段落、失活回调及数据集更换回调。

- 选中资产通过共享资产 ID 联系，不读取其他模块组件的内部状态。
- “在此配置蜜点”通过可选 `deployment.prepare` 命令传递资产 ID。没有模块则不显示入口。
- 导入拓扑通过 `onDatasetReplaced(snapshot)` 通知扩展。部署自行撤销草稿、取消模拟计时器，将缺失主机/中断实例标为需复核，保留历史实例，不删除记录。
- 聊天消费模块 assistant 契约；部署和归因关键词、上下文、回复在各自模块。在线 AI 传输与任务流程仍是现有共享能力，本次未重写后端执行器。
- 报告由拓扑构造，其他模块仅提供可选文本段落，不要求拓扑导入它们。

## 兼容与运行方式

默认客户端和网页版仍展示三个页面。原有任务键、资产、对话、草稿和实例记录保留。部署/归因详情视图新增各自命名空间；拓扑沿用原 `rightView`。

```sh
npm run desktop      # Windows 完整客户端
npm run dev:web      # 三页面网页开发
npm run build:web
npm run preview:web  # 三页面网页预览
```

代码模块可以独立维护，但不拆成独立应用。仅测试夹具会检查禁用其他模块时的依赖和旧状态兼容，不提供拓扑专用产品或预览命令。

**功能边界**：拆分不等于网络采集或真实部署完成。网页版默认仍用样例与规则回复；现有客户端服务端接入保持原状。统一执行计划仍有风险/布点等流程阶段，这些阶段不要求加载对应 UI 模块，也不代表已实现真实业务。

## 验收与防回退

- `npm test`、`npm run build`、`npm run build:web`、`npm run check:modules`。
- 内部测试构建检查 Rollup 实际模块依赖；若引入 deployment/attribution 实现或部署领域规则，构建失败。CI 执行完整产品构建和内部边界检查，边界产物仅在 `.local/module-check/`。
- Windows：`npm run test:desktop`、`npm run test:web`、`npm run test:modules`。
- `test:modules` 使用隔离浏览器和合成数据，覆盖禁用模块的旧状态、2D/3D、节点聊天、计划暂停/取消、观测导入、独立任务与刷新恢复。
- 涉及公共任务连接时，继续运行现有 server/collection/inventory/agent 集成测试；测试使用专用本地数据与替身，不扫描真实网络。
