# Mori

在自己的电脑和 SSH 服务器上使用编码智能体的独立桌面工作台。

[English](./README.md) · [安装与容器指南](./docs/ssh-containers.md) · [使用流程](./docs/mori-workflows.md)

Mori 使用系统 OpenSSH 连接服务器，自动部署随安装包提供的服务端程序并在后台启动，显示该服务器的项目、会话、终端和文件。无需 Mori 账号、中继、systemd、root 权限或额外公网端口。

- 在本机或工作服务器上运行 Claude Code、Codex CLI 等支持的编码智能体。
- 打开远程文件夹作为项目，也可先在目录浏览器中新建文件夹。
- 另一台控制端连接同一服务器后，可发现并接管 Mori 创建的会话。
- 使用固定服务器 ID，隔离共享 home 的不同容器。
- 独立的应用标识、配置目录、锁和图标，支持与 Kettu 共存。

编码智能体及其服务商凭据保存在选中的工作电脑上。智能体自身的登录与应用账号不同，Mori 不要求注册应用账号。

Windows 预览版安装包在本地构建后的 `dist/` 目录，内含 Linux x64 服务端。可复制到另一台 Windows 安装，控制端无需 Node.js。预览包尚未签名。构建步骤见 [CONTRIBUTING.md](./CONTRIBUTING.md)。

容器替换后，保留的 home 能保存会话历史，但不能恢复已经销毁的进程。固定 ID 和重连规则见安装指南。

## 来源与许可证

Mori 基于 [Kettu](https://github.com/KettuAI/Kettu) 修改，上游由 KettuAI 及其贡献者开发。Mori 是独立发行版，并非 Kettu 官方版本。

保留原始版权与许可证声明，详见 [LICENSE](./LICENSE)、[LICENSE-EXCEPTION](./LICENSE-EXCEPTION) 和随包附带的第三方声明。Mori 森林图形为本分支原创。
