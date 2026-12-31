<img src="../assets/icon.svg" width="96" height="96" alt="TunnelDesk" />

# TunnelDesk

[한국어](../../.github/README.md) · [English](README.en.md) · [简体中文](README.zh-CN.md) · **繁體中文** · [日本語](README.ja.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · [Español](README.es.md) · [Português](README.pt.md)

TunnelDesk 是以 [TailRemote](https://github.com/LewisOrton/tailremote) 為基礎的遠端桌面專案，目標是**預設透過 WireGuard 內部網路連線**，支援 Windows 與 macOS 主機。

> [!IMPORTANT]
> 本專案不是 TailRemote 的官方版本，與原作者及 WireGuard 專案均無關聯。

## 目前狀態

最新版本 0.2.0 以 TailRemote v2.6.0 為基礎。**Windows 安裝程式可從 [Releases](https://github.com/ghshin/tunnelDesk/releases) 下載。** 安裝程式沒有程式碼簽章，可能會出現「Windows 已保護您的電腦」提示。macOS 沒有安裝程式，需要[自行建置](../README.md#macos-빌드)（說明為韓文）。

與 TailRemote 的不同：

- 無論通道名稱為何，都能辨識 WireGuard 介面卡
- 優先選擇 WireGuard 位址
- 即使已安裝 Tailscale，也預設使用 Direct Network（LAN / VPN）
- 瀏覽器介面的翻譯檔由自己的主機提供，不再從原作者的伺服器下載
- 同時顯示 TunnelDesk 版本及其所依據的 TailRemote 版本
- 關閉原版的自動更新
- 可與原版 TailRemote 分別安裝並同時執行
- 重新啟動瀏覽器或主機後，仍保持以存取碼登入的狀態
- 連線結束後自動鎖定主機（Windows，預設關閉）

## 文件

以韓文 README 為準。下列前三份文件僅提供韓文版。

- [修改規則與上游合併流程](../README.md)
- [上游檔案修改紀錄](../core-touchpoints.md)
- [設計決策](../decisions/)
- [原版 TailRemote README](../../docs/i18n/README.zh-TW.md)

## 授權條款

與原版相同，採用 [AGPL-3.0](../../LICENSE)。TailRemote 的著作權屬於 Lewis Orton 及其貢獻者。TunnelDesk 自 2026-12-23 起進行修改。所含第三方元件請參閱 [THIRD_PARTY_LICENSES.md](../../THIRD_PARTY_LICENSES.md)。
