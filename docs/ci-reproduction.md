# CI 安装失败复现与修复

提交 `9d3cb25` 的 Actions run `35753096124` 在 `npm ci` 失败：锁文件引用了不存在的 `tinyglobby-0.4.07.tgz`，npm 返回 E404。checkout 和 setup-node 均成功，测试与构建因安装失败未执行。

此前本机使用的 npm 包缓存命中了同一 integrity 对应的内容，掩盖了错误的版本号与下载 URL。使用空缓存能稳定复现该错误。

修复在没有 node_modules 和旧锁文件的独立目录中，从 package.json 和官方 npm 元数据重新生成 package-lock.json；tinyglobby 恢复为 0.2.17，并修正依赖它的版本范围及其他不一致的包元数据。没有通过手改 tarball URL、关闭完整性校验或跳过检查处理问题。

工作流继续执行安装、测试、构建；新增 Windows 矩阵覆盖客户端开发环境，保留 Ubuntu 检查。Node 固定为 24.20.0，自带 npm 11.19.0；.nvmrc 同步该版本。

本地 Ubuntu 复查还暴露了第二个问题：项目的 postinstall 直接调用 Electron 44 的 install.js，而该版本安装器不读取 ELECTRON_SKIP_BINARY_DOWNLOAD。原 CI 虽然设置了这个变量，仍可能下载桌面二进制。新增安装包装脚本明确读取该开关；正常开发安装仍下载 Electron，安装器错误仍返回非零状态。针对跳过下载、正常调用和错误传递补充测试，未跳过任何 CI 安装、测试或构建步骤。

## 本机复现（PowerShell）

先使 PATH 中的 Node/npm 与工作流一致。在仓库根目录执行，新的缓存路径由时间戳生成，不需要清空用户全局缓存。

```powershell
node --version # v24.20.0
npm --version  # 11.19.0
$env:ELECTRON_SKIP_BINARY_DOWNLOAD = '1'
$env:npm_config_cache = Join-Path $PWD ('.local/npm-ci-' + [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())
npm ci
if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' }
npm test
if ($LASTEXITCODE -ne 0) { throw 'npm test failed' }
npm run build
if ($LASTEXITCODE -ne 0) { throw 'npm run build failed' }
```

三条 npm 命令与工作流完全一致。Electron 二进制下载开关是原 CI 已有设置：单元测试与前端构建不需要桌面可执行文件，检查本身并未跳过。要运行桌面交互测试，先移除该环境变量并执行 `node node_modules/electron/install.js`，再执行 `npm run test:desktop`。

## 本地验证结果

- Windows：相同 Node/npm 版本、全新缓存的 npm ci → npm test → npm run build 全通过，15 项测试无跳过。
- WSL Ubuntu 22.04：相同版本、独立源码目录与全新缓存，以上三条命令全通过，15 项测试无跳过。本机系统版本与托管 Ubuntu runner 不同，托管检查仍需推送后确认。
- 取消下载开关后，新的 postinstall 正常安装 Electron，Windows 桌面集成测试通过。
