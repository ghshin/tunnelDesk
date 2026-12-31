<img src="../assets/icon.svg" width="96" height="96" alt="TunnelDesk" />

# TunnelDesk

[한국어](../../.github/README.md) · [English](README.en.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · **Deutsch** · [Français](README.fr.md) · [Español](README.es.md) · [Português](README.pt.md)

TunnelDesk ist ein Remote-Desktop-Projekt auf Basis von [TailRemote](https://github.com/LewisOrton/tailremote), das **standardmäßig dein privates WireGuard-Netzwerk** verwenden soll. Es richtet sich an Windows- und macOS-Hosts.

> [!IMPORTANT]
> Dies ist keine offizielle TailRemote-Version. Es besteht keine Verbindung zum ursprünglichen Autor oder zum WireGuard-Projekt.

## Aktueller Stand

Die aktuelle Version 0.2.0 basiert auf TailRemote v2.6.0. **Das Windows-Installationsprogramm gibt es unter [Releases](https://github.com/ghshin/tunnelDesk/releases).** Es ist nicht signiert, daher kann die Warnung „Der Computer wurde durch Windows geschützt“ erscheinen. Für macOS gibt es kein Installationsprogramm; du musst es [selbst bauen](../README.md#macos-빌드) (Anleitung auf Koreanisch).

Unterschiede zu TailRemote:

- WireGuard-Adapter unabhängig vom Tunnelnamen erkennen
- Die WireGuard-Adresse bevorzugt auswählen
- Direct Network (LAN / VPN) als Standard verwenden, auch wenn Tailscale installiert ist
- Übersetzungen der Browser-Oberfläche vom eigenen Host statt vom Server des ursprünglichen Autors laden
- Die TunnelDesk-Version und die zugrunde liegende TailRemote-Version anzeigen
- Das automatische Update des Originals abschalten
- Getrennt vom originalen TailRemote installieren und gleichzeitig ausführen
- Die Anmeldung mit dem Zugangscode bleibt nach einem Neustart des Browsers oder Hosts erhalten
- Den Host nach dem Ende der Verbindung automatisch sperren (Windows, standardmäßig aus)

## Dokumentation

Maßgeblich ist die koreanische README. Die ersten drei Dokumente gibt es nur auf Koreanisch.

- [Änderungsregeln und Ablauf beim Upstream-Merge](../README.md)
- [Protokoll der Änderungen an Upstream-Dateien](../core-touchpoints.md)
- [Designentscheidungen](../decisions/)
- [Originale TailRemote-README](../../docs/i18n/README.de.md)

## Lizenz

[AGPL-3.0](../../LICENSE), wie das Original. Das Urheberrecht an TailRemote liegt bei Lewis Orton und den Mitwirkenden. TunnelDesk wird seit dem 2026-12-23 verändert. Informationen zu enthaltenen Drittkomponenten stehen in [THIRD_PARTY_LICENSES.md](../../THIRD_PARTY_LICENSES.md).
