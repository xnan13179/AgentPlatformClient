# 2026-09-27：模块协作隔离与回归门槛

## 范围

仅修改 AgentPlatformClient，工作分支 feat/LiShiCheng-prototype，基于 bfcdb44（此前三页面模块拆分已合并 main）。本轮不修改 main，不创建 CODEOWNERS，不修改远程保护规则；审核人与合并策略由团队另行确定。Server、Doc、Browser 仓库不改动。

## 已实现

- 从公共大样式表中抽出拓扑布局、部署仓库/实例、归因攻击链/时间线等模块专属规则，放入各自 features/<模块>/styles.css，并格式化为可维护样式。
- App 添加 data-feature 页面作用域，三个页面仍统一运行。归因动画使用 attribution- 前缀。证据卡片、预览提示、状态标签、2D/3D 和任务 UI 等实际共用样式继续共享。
- 新增 TypeScript AST 依赖检查和 PostCSS 样式检查；明确 feature、组装入口、公共层和领域/传输层的依赖方向。限制别名、转导出、类型和动态导入绕过规则。
- npm test 自动执行检查；新增违规依赖/样式的反例单元测试。
- 网页回归覆盖模块类名与部署作用域样式不会跨页生效。
- CI 增加 Windows 的 desktop/web/modules 三组界面回归，保留原有 Windows/Linux 安装、单元测试、双端构建与 Rollup 边界检查。
- 增加 PR 模板，要求列出共享组件和接口的修改、调用方、兼容性与回归证据；更新 README 与模块边界文档。
- PostCSS 8.5.28 从既有传递依赖提升为明确开发依赖，更新根锁文件及网页导出锁文件。

## 共享组件或接口改动（可用于 PR 描述）

| 文件/范围 | 改动与影响 |
| --- | --- |
| workbench/src/App.tsx | 仅根节点增加 data-feature，不改变状态键、任务行为或导航 |
| workbench/src/styles.css | 移走模块专属规则；基础控件和共用画布规则仍共享 |
| 各 features 的 useModule/styles.css | 自己导入、维护有作用域的样式；不增加跨模块业务依赖 |
| package.json / 两份锁文件 / scripts/check-architecture.mjs | 增加开发期检查；运行时 API、桌面桥接、服务端协议均不改 |
| .github/workflows/ci.yml | 新增 Windows 界面回归，不删除或跳过已有检查 |
| README / 模块文档 / PR 模板 | 明确共享改动需要说明影响范围，尚无强制人工审批规则 |

## 本地验证

- npm test：33 项通过（包括 3 项新架构测试），依赖与样式扫描通过。
- npm run build、npm run build:web、npm run check:modules：通过。
- test:desktop：通过，覆盖 2D/3D、模拟部署、切页、计划与恢复。
- test:web：通过，覆盖完整三页面、根路径/子目录、样式隔离、导入、任务保存、无外部请求。
- test:modules：通过，覆盖内部禁用扩展时的拓扑、旧状态、节点聊天、计划控制和任务隔离。
- 网页源码导出后，在新目录执行 npm ci --ignore-scripts --offline 和 npm run build：通过，锁文件与独立交付保持可用。
- 样式隔离测试最初把 CSS outlineWidth 作为可见性判据，在 Windows 缩放/Chromium 下失败（7px 取整及 none 仍有默认计算宽度）；修正为严格检查 outlineStyle 和颜色，未放宽跨页不可见的要求。

## 尚存边界

本轮是维护隔离，不新增真实采集、部署或归因后端。公共画布、任务流程、存储及契约仍会影响多个页面，必须说明调用方并回归。未运行服务端集成测试，因为没有修改任务/传输/后端行为；未执行真实网络探测。新增 CI 配置的远程结果须在推送后确认，不能用本地通过代替。未修改 main、未配置强制审查。


## 后续集成与网页版职责澄清

- 模块隔离改动已通过远程 Windows/Linux 检查与 Windows UI 回归，由 PR #3 合入 main（57a3b92）。上文“不修改 main”记录的是最初个人分支开发阶段。
- 本团队负责 C/S；apps/browser 是已随 Client 上传的可运行网页参考入口，不是 B/S 正式方案。具体形式、UI、技术栈、业务实现和部署由 B/S 团队决定，可选择复用、调整或不采用。
- 本次仅修改 README、apps/browser/README.md 与此记录，不更改运行代码，不修改 AgentPlatformBrowser 仓库。后续导出源码时会自动带上更新后的参考说明。
