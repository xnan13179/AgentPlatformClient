# 客户端迁移记录

来源：HoneyAgent 0.5.1 本地正式工程，提交 `5d0018e`。
目标：`xnan13179/AgentPlatformClient` 的 `feat/LiShiCheng-prototype` 分支。

迁移仅复制受 Git 管理的客户端源码、测试、接口快照和相关开发文件。没有复制来源仓库 .git、依赖、用户数据、密钥、安装包或本地数据库。目标仓库原有 Initial commit 保留。

在目标仓库执行全新 npm ci 时发现来源锁文件中 tmp-promise@3.0.3 错写了 tmp 依赖范围；已按官方 npm 元数据更正为 ^0.2.0。独立安装、13 项单元测试、TypeScript/Vite 构建和 Electron 集成测试通过。依赖实际安装在本仓库，无指向旧工程的目录链接。

原工程的 `services/control-plane` 尚未迁入 AgentPlatformServer，总体架构文档尚未迁入 AgentPlatformDoc；本次没有修改其他三个仓库。后续需要对应仓库本地路径、工作分支，以及服务端组的框架与接口约定。

UI 模块先在客户端仓库内维护，浏览器团队可以审阅结构。决定共享发布方式前，不自动复制到 Browser 仓库。OpenAPI 快照对应开发 API，只存档演示计划，不执行真实工具；服务端更新后需同步客户端类型与适配器。

以上为 0.5.1 迁移时的历史状态。0.6.0 已在本地 Server 功能分支实现持久运行与独立 Worker，Client 改用 /api/v1/runs 接口。Doc 记录本批架构与验收步骤；B/S 未修改，本批不推送远程。
