# 参与 Mori 贡献

[English](./CONTRIBUTING.md)

Mori 是面向本机与 SSH 工作区的 Kettu 独立分支。工程、界面、安全、依赖与 Git 规则见
[AGENTS.md](./AGENTS.md)。部署、共享 home、固定服务器 ID 和预览安装包说明见
[SSH／容器指南](./docs/ssh-containers.md)，完整使用流程见
[流程检查文档](./docs/mori-workflows.md)。

## 改动范围与评审

保持改动聚焦，说明具体问题、改动后的行为和验证结果。从准备扩展的 Mori 版本建立特性分支，
必要时在评审中说明基线。不要把上游分支或上游发行包当作 Mori 构建。

提交前阅读并验证全部 diff，包括编码工具产生的改动。界面改动需要浅色、深色以及大小窗口的
修改前后证据。复用已有组件、图标基础组件和主题变量。新增依赖仍须遵循 AGENTS.md 中的
维护者批准规则。

提交和评审标题使用英文 Conventional Commits，祈使句主题最多 50 个字符，正文解释改动原因。
保留 [LICENSE](./LICENSE)、[LICENSE-EXCEPTION](./LICENSE-EXCEPTION) 以及第三方源码中的
许可和版权声明。上游作者信息放在来源说明中，不作为 Mori 的产品名称、图形或登录流程。

请勿在问题反馈中公开凭据、私钥或未经脱敏的诊断记录。提供复现步骤、操作系统与架构、Mori
版本，以及工作是在本机还是 SSH 服务器上运行。用不同的固定 ID 区分服务器，无需公开私有
主机名或认证材料。

## 从源码运行

使用 Node.js 22.13 或更新版本，以及 `package.json` 固定的 pnpm 版本：

```sh
pnpm install --frozen-lockfile
pnpm dev
```

开发环境使用独立的 `Mori Dev` 配置。并行运行多个检出目录时，用 `MORI_USER_DATA` 指定不同
的配置目录，并为每个实例设置不同的调试端口。例如在 PowerShell 中：

```powershell
$env:MORI_USER_DATA = 'C:\temp\mori-feature'
$env:REMOTE_DEBUGGING_PORT = '9223'
pnpm dev
```

这些变量只属于当前开发终端。开发配置应与已安装 Mori 的配置分开。每个控制端都需要自己可用
的系统 OpenSSH 配置。Mori 会向服务器上传匹配的内置 daemon，并在后台启动；本地开发无需
安装系统服务。

## 检查改动

本分支已关闭 GitHub Actions，请在本地运行适用的检查：

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

标准构建会执行类型检查，并将桌面端、daemon、网页端和查看器构建到 `out/`。
`pnpm build:only` 跳过类型检查。测试范围以及不添加 UI 单元测试的规则见 AGENTS.md；界面
改动使用现有的渲染检查和真实应用 GUI 检查。记录实际结果、已知失败与平台限制，不能将未执行
的检查写成通过。

构建后，在临时配置中运行真实桌面应用检查：

```sh
node tools/gui-smoke/run.mjs --app <electron-executable> --arg .
node tools/gui-smoke/run.mjs --app <electron-executable> --arg . --locale zh-CN --sidebar activity
```

将 `<electron-executable>` 替换为已安装的 Electron 程序，例如 Windows 上的
`node_modules/electron/dist/electron.exe`。保留 Chromium 沙箱。报告和截图保存在
`gui-smoke-results/`。还要在浅色和深色主题下查看本次改动的流程；自动遍历界面不等于验证了
真实 SSH 部署。

## 图形与安装包

Mori 的原创应用和托盘图形由 `tools/brand/mori.mjs` 生成。通过仓库的 Electron 运行时重新生成：

```sh
node node_modules/electron/cli.js tools/brand/build.mjs
```

图形源码和生成结果一起提交，确保桌面、托盘、网页和安装包的标记保持一致。内部兼容键可能
保留历史名称；不要用重命名持久化键或协议来代替替换可见品牌。

在 daemon 的目标系统和架构上构建，将校验过的归档放入 `resources/ssh-packages/`，再打包
桌面控制端。具体依赖和离线安装命令见 SSH／容器指南。缺少分支自己的归档时必须明确报错，
不能转而下载上游发行包。

准备归档并执行 `pnpm build` 后，可生成 Windows x64 预览安装包：

```sh
pnpm exec electron-builder --win nsis --x64 --publish never --config.directories.output=dist/mori-preview
```

输出目录应与正在运行的免安装应用所在目录分开。macOS 和 Linux 安装包需要满足目标平台的原生
构建条件并实际验证；在 macOS 上打包前先构建 Dock 和进程控制辅助程序。可选的计算机操作、
远程桌面和原生浏览器辅助程序使用 `package.json` 中各自的构建或获取命令；预览包缺少它们时
应明确记录。

上述命令都不会发布发行版。本分支的应用更新采用手动安装方式。保留的通用网页／中继开发脚本
和上游兼容模块不属于 Mori 支持的账号或部署流程。智能体服务商的认证与更新独立于应用账号和
应用更新。
