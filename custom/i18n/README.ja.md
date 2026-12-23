<img src="../assets/icon.svg" width="96" height="96" alt="TunnelDesk" />

# TunnelDesk

[한국어](../../.github/README.md) · [English](README.en.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · **日本語** · [Deutsch](README.de.md) · [Français](README.fr.md) · [Español](README.es.md) · [Português](README.pt.md)

TunnelDesk は [TailRemote](https://github.com/LewisOrton/tailremote) をもとに、**WireGuard の内部ネットワーク接続を標準にする**リモートデスクトッププロジェクトです。Windows と macOS のホストを対象とします。

> [!IMPORTANT]
> TailRemote の公式版ではなく、原作者とも WireGuard プロジェクトとも関係ありません。

## 現在の状態

**開発中です。** TailRemote v2.4.0 をもとにした Windows 版と macOS 版のコードには以下の変更が含まれています。配布ファイルはありません。すぐに使えるプログラムが必要な場合は、[オリジナルの TailRemote](https://github.com/LewisOrton/tailremote) をご利用ください。

最初のバージョン（0.1.0）の変更点：

- トンネル名に関係なく WireGuard アダプターを認識する
- WireGuard のアドレスを優先して選択する
- Tailscale がインストールされていても Direct Network（LAN / VPN）を標準で使う
- ブラウザー画面の翻訳ファイルを、原作者のサーバーではなく自分のホストから配信する
- TunnelDesk のバージョンと、もとになった TailRemote のバージョンを両方表示する
- オリジナルの自動更新を無効にする
- オリジナルの TailRemote とは別にインストールし、同時に実行できる

## ドキュメント

韓国語の README を正とします。以下のうち最初の 3 つは韓国語のみです。

- [変更ルールと上流のマージ手順](../README.md)
- [上流ファイルの変更記録](../core-touchpoints.md)
- [設計上の決定](../decisions/)
- [オリジナルの TailRemote README](../../docs/i18n/README.ja.md)

## ライセンス

オリジナルと同じ [AGPL-3.0](../../LICENSE) です。TailRemote の著作権は Lewis Orton とそのコントリビューターに帰属します。TunnelDesk は 2026-12-23 から変更を加えています。同梱の外部コンポーネントについては [THIRD_PARTY_LICENSES.md](../../THIRD_PARTY_LICENSES.md) をご覧ください。
