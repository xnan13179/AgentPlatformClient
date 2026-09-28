# 工作区模块边界

当前主责是网络拓扑开发和维护，但产品保持一个平台、三个页面统一运行。蜜点部署和归因分析作为可选展示模块保留，不在本次实现真实部署、攻击事件关联或归因引擎。

## 目录与职责

- `packages/workbench/src/App.tsx`：任务级组装、共享执行计划与聊天会话、服务端绑定、导航和通知。不得重新加入部署草稿或攻击事件的业务判断。
- `features/topology/ui/TopologyWorkspace.tsx`：拓扑工作区布局、指标和观测数据说明。
- `features/topology/ui/TopologyInspector.tsx`：资产、连接证据详情；可选动作由组装层注入。
- `features/topology/state/useTopology.ts`：任务隔离的资产快照、选中节点、布局、筛选及增量展示。领域推导仍在 `packages/domain`。
- `features/topology/useModule.tsx`：模块界面槽位与 AI 上下文/动作适配；`model/report.ts` 构造拓扑报告。
- `features/deployment/`：部署草稿、模板、预检、模拟实例及其 UI，独立维护。
- `features/attribution/`：演示事件、回放状态、攻击链和证据 UI，独立维护。
- `workspace/graph/`：共享 2D/3D 画布；`workspace/` 还存放聊天展示、详情通用组件与模块契约。
- `task/state/`、`task/ui/`、`task/setup/`、`task/progress/`：任务数据与本机存储、列表与操作、创建流程、过程展示分别维护。
- `platform/` 与 `settings/`：平台采集/连接界面和应用设置；服务端执行规则不放在客户端。

完整目录归属见 [客户端工作台目录与职责](workbench-structure.md)。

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

## 模块样式与自动依赖检查（2026-09-27）

每个模块在自己的 `useModule.tsx` 导入 `styles.css`。App 根节点使用 `data-feature={page}`，覆盖当前页的侧栏、画布和详情，避免增加布局包装层。CSS 选择器必须以对应的 `[data-feature="..."]` 加后代选择器开头；归因目录名为 attribution，页面 ID 为 analysis。模块内动画定义使用目录名作为前缀。不要使用全局 @import、@font-face 或越界的兄弟选择器。

公共基础样式、2D/3D 画布、证据卡片、状态标签仍在公共层，因为不止一个模块使用；它们的修改需要跨页回归。新的弹窗若挂到 app-shell 之外，应明确设计公共弹窗接口或独立作用域，不能靠添加全局规则绕过检查。

`scripts/check-architecture.mjs` 使用 TypeScript AST 和 tsconfig 的模块解析检查导入、导出转发、类型引用和动态导入，支持路径别名；计算出的动态导入不允许用于绕过边界。规则包括：

1. feature 不能引用另一个 feature 的实现或样式，类型也统一通过公共契约交换。
2. 公共组件不能反向引用 feature。App 仅保留已声明的拓扑组装入口；extensions 仅可引用两个扩展的 useModule。
3. feature 不引用 App/扩展组装层，避免依赖循环。
4. domain、contracts、api-client 不引用 workbench、apps、React 或 Electron。
5. feature 下所有 CSS 自动解析并检查作用域和动画命名；语法错误直接使检查失败。

`npm test` 首先执行边界检查，再运行单元测试。反例测试覆盖跨模块引用、共享层反向依赖、别名/转导出/类型/动态导入、越界 CSS、全局动画等。已有 Rollup 实际依赖检查继续保留，二者互补。

CI 新增 Windows 界面任务：构建后执行 test:desktop、test:web、test:modules。普通双系统安装/单元/构建检查不删减。网页回归额外把其他模块的类名放入当前页，并注入仅限部署页的测试样式，验证不会跨页应用。

共享改动通过 PR 模板列明，不配置 CODEOWNERS 或远程分支保护。测试无法自动判断所有产品语义是否兼容；共享契约、存储格式或画布行为变更仍需要团队评审。
