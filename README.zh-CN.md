# Mori · 森里

[English](README.md) · [上游项目](https://github.com/KettuAI/Kettu) · [容器使用指南](docs/ssh-containers.md)

面向 SSH 服务器和 Linux 容器的编码 Agent 桌面工作台。基于 KettuAI 的 Kettu，保留其 Agent、会话与终端界面。

Mori 可以与原版 Kettu 同时安装运行，应用 ID、数据目录、单实例锁、链接协议和后台注册项均独立。
不会自动迁移或打开原版的数据目录。

- 每个控制端通过系统 OpenSSH 直接连接服务器，无须 Kettu 账号或中继。
- 按需启动脱离 SSH 的后台 daemon，断开 SSH 后继续运行，无须 systemd。
- 新控制端连接后，可以发现并接管该服务器上已有的 Mori 会话。
- 支持配置固定服务器标识，为共享 home 的不同容器隔离安装文件、身份与会话数据。
- 保留 home 即可保留会话记录；运行 socket 放在容器本地 /tmp。容器销毁的 Agent 和终端进程不能靠记录复活。
- 生产入口禁用云服务、中继、局域网监听、P2P 和上游自动更新。
- daemon 会拒绝上游自更新；升级时由控制端分发新的本 fork 安装包。
- 已删除全部 GitHub Actions 工作流，并禁用仓库 Actions。

## 使用

构建本 fork 的桌面程序，以及符合服务器系统和架构的 daemon 包。打包桌面程序前，把归档放到
resources/ssh-packages；也可在启动程序前设置 MORI_PACKAGES，指向归档所在目录。
上游发行版二进制不包含这些改动。

打开「设置 > 计算机 > 添加」，填写 SSH 地址和「固定服务器标识」。连接同一服务器的所有控制端使用相同标识；
共享 home 的不同服务器使用不同标识。例如，所有控制端分别为两台服务器填写 pro6000x2 和 l20x4。

存储路径、依赖、daemon 包构建、手动启停、升级以及重启行为见[容器使用指南](docs/ssh-containers.md)。
开发命令和本地检查见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 维护与许可

本 fork 的运行策略和服务器隔离逻辑放在 daemon 与 SSH 代码旁的小模块中。
保留上游通用协议模块及其测试，生产入口统一实施 SSH 策略。

Kettu 使用 AGPL-3.0 许可，并为 affectUI 提供额外许可，详见 [LICENSE](LICENSE) 和
[LICENSE-EXCEPTION](LICENSE-EXCEPTION)。保留原有版权及第三方声明。
