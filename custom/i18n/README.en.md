<img src="../assets/icon.svg" width="96" height="96" alt="TunnelDesk" />

# TunnelDesk

[한국어](../../.github/README.md) · **English** · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · [Español](README.es.md) · [Português](README.pt.md)

[TailRemote](https://github.com/LewisOrton/tailremote) reworked to use **your private WireGuard network by default**. TunnelDesk is a remote desktop project for Windows and macOS hosts.

> [!IMPORTANT]
> This is not an official TailRemote release and is not affiliated with its author or with the WireGuard project.

## Status

Version 0.2.0, the latest version, is based on TailRemote v2.6.0. **Get the Windows installer from [Releases](https://github.com/ghshin/tunnelDesk/releases).** It is not code-signed, so Windows may show a "Windows protected your PC" warning. There is no installer for macOS; [build it yourself](../README.md#macos-빌드) (instructions in Korean).

Differences from TailRemote:

- Recognize WireGuard adapters whatever the tunnel is named
- Select the WireGuard address first
- Use Direct Network (LAN / VPN) by default, even when Tailscale is installed
- Serve the browser viewer's translations from your own host instead of the original author's server
- Show both the TunnelDesk version and the TailRemote version it is based on
- Turn off the original auto-update
- Install and run alongside the original TailRemote
- Stay signed in with the access code after restarting the browser or the host
- Optionally lock the host when a session ends (Windows, off by default)

## Documentation

The Korean README is the reference version. The first three documents below are in Korean only.

- [Change rules and upstream merge process](../README.md)
- [Record of changes to upstream files](../core-touchpoints.md)
- [Design decisions](../decisions/)
- [Original TailRemote README](../../README.md)

## License

[AGPL-3.0](../../LICENSE), the same as the original. TailRemote is copyright Lewis Orton and its contributors. TunnelDesk has been modified since 2026-12-23. For bundled third-party components, see [THIRD_PARTY_LICENSES.md](../../THIRD_PARTY_LICENSES.md).
