<img src="../assets/icon.svg" width="96" height="96" alt="TunnelDesk" />

# TunnelDesk

[한국어](../../.github/README.md) · [English](README.en.md) · **简体中文** · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · [Español](README.es.md) · [Português](README.pt.md)

TunnelDesk 是基于 [TailRemote](https://github.com/LewisOrton/tailremote) 的远程桌面项目，目标是**默认通过 WireGuard 内网连接**，支持 Windows 和 macOS 主机。

> [!IMPORTANT]
> 本项目不是 TailRemote 的官方版本，与原作者及 WireGuard 项目均无关联。

## 当前状态

最新版本 0.2.0 基于 TailRemote v2.6.0。**Windows 安装程序可从 [Releases](https://github.com/ghshin/tunnelDesk/releases) 下载。** 安装程序没有代码签名，可能会出现“Windows 已保护你的电脑”提示。macOS 没有安装程序，需要[自行构建](../README.md#macos-빌드)（说明为韩语）。

与 TailRemote 的不同：

- 无论隧道叫什么名字，都能识别 WireGuard 适配器
- 优先选择 WireGuard 地址
- 即使已安装 Tailscale，也默认使用 Direct Network（LAN / VPN）
- 浏览器界面的翻译文件由自己的主机提供，不再从原作者的服务器下载
- 同时显示 TunnelDesk 版本及其所基于的 TailRemote 版本
- 关闭原版的自动更新
- 可与原版 TailRemote 分别安装并同时运行
- 重启浏览器或主机后，仍保持用访问码登录的状态
- 连接结束后自动锁定主机（Windows，默认关闭）

## 文档

以韩语 README 为准。下面前三份文档仅提供韩语版。

- [修改规则与上游合并流程](../README.md)
- [上游文件修改记录](../core-touchpoints.md)
- [设计决策](../decisions/)
- [原版 TailRemote README](../../docs/i18n/README.zh-CN.md)

## 许可证

与原版相同，采用 [AGPL-3.0](../../LICENSE)。TailRemote 的版权归 Lewis Orton 及其贡献者所有。TunnelDesk 自 2026-12-23 起进行修改。所含第三方组件请参阅 [THIRD_PARTY_LICENSES.md](../../THIRD_PARTY_LICENSES.md)。
