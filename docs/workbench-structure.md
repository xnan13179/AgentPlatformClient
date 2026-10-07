# 客户端工作台目录与职责

`apps/web` 是桌面渲染器入口，`apps/browser` 是参考网页入口，两者复用 `packages/workbench`。跨端数据类型放在 `packages/contracts`，无界面业务规则放在 `packages/domain`，请求客户端放在 `packages/api-client`；Electron 主进程与安全桥接留在 `apps/desktop`。

## 工作台目录

| 位置 | 负责内容 | 修改时的主要检查 |
| --- | --- | --- |
| `src/App.tsx`、`src/Shell.tsx` | 页面与任务组装、模块切换、跨模块回调 | 桌面、网页、单模块回归 |
| `src/module-navigation.css` | 顶部横向模块导航与模块侧栏标题布局 | 桌面、网页、窄屏回归 |
| `src/features/<模块>/useModule.tsx` | 模块入口：页面槽位、详情标签、AI 上下文和命令 | 对应模块与架构检查 |
| `src/features/<模块>/ui/` | 该模块独有的页面与详情组件 | 对应模块界面回归 |
| `src/features/<模块>/state/` | 任务隔离的 React 状态与模块操作 | 数据恢复与模块回归 |
| `src/features/<模块>/model/` | 不依赖 React 界面的数据、布局和投影；核心规则仍在 `packages/domain` | 单元与模块回归 |
| `src/features/<模块>/styles.css` | 以 `data-feature` 限定的模块样式 | 架构检查与跨页回归 |
| `src/workspace/`、`src/workspace/graph/` | 共享契约、聊天、通用详情、2D/3D 画布与选择 | 三个模块的界面回归 |
| `src/task/state/` | 任务类型、本机存储、执行计划适配、部署输入快照 | 数据恢复与任务隔离回归 |
| `src/task/ui/`、`src/task/setup/`、`src/task/progress/` | 任务列表、任务操作、创建流程和过程展示 | 桌面与网页任务回归 |
| `src/platform/server/`、`agent/`、`collection/`、`inventory/`、`observation/`、`evidence/` | 平台连接及采集 UI；不实现服务端执行器 | 对应合成数据集成回归 |
| `src/settings/` | AI、网页和平台设置界面 | 设置回归 |
| `src/lib/` | 不含页面状态的共享展示辅助函数 | 单元检查 |

## 依赖方向

`App/Shell → 模块入口、task、platform、settings、workspace`；`模块 → 自身 ui/state/model、workspace、task/state、contracts/domain`。`workspace` 和 `task` 不反向导入某个模块实现。2D/3D 共用图数据与选中资产；蜜点标记通过 `GraphDecorations` 传给画布。

新增功能先放进对应模块的 `ui/`、`state/` 或 `model/`。只有被两个以上模块真正共用的组件才进入 `workspace/`；本机任务记录进入 `task/state/`，平台请求与采集界面进入 `platform/`。不要把新组件继续平铺到 `src/` 根目录。模块组装入口固定，不能为切换页面条件调用 React hooks。

顶部 `module-switcher` 负责模块切换；左侧仅呈现当前模块的任务与操作。桌面和网页的实际入口分别是 `apps/web/src/main.tsx` 与 `apps/browser/src/main.tsx`，两者加载同一份导航样式。

这次目录整理保留了现有本机存储键、任务格式和模块入口。`App.tsx` 与平台面板仍是较大的编排文件，后续拆分时应先划定状态与回调边界，再逐步提取，不改变当前的执行或恢复语义。详见 [工作区模块边界](workspace-modules.md)。
