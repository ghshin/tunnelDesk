<img src="../assets/icon.svg" width="96" height="96" alt="TunnelDesk" />

# TunnelDesk

[한국어](../../.github/README.md) · [English](README.en.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · **Español** · [Português](README.pt.md)

TunnelDesk es un proyecto de escritorio remoto basado en [TailRemote](https://github.com/LewisOrton/tailremote) y pensado para usar **de forma predeterminada tu red privada WireGuard**. Está dirigido a equipos Windows y macOS.

> [!IMPORTANT]
> No es una versión oficial de TailRemote ni está afiliado a su autor o al proyecto WireGuard.

## Estado actual

La primera versión, 0.1.0, se basa en TailRemote v2.5.1. **El instalador para Windows está en [Releases](https://github.com/ghshin/tunnelDesk/releases).** No tiene firma de código, por lo que puede aparecer el aviso «Windows protegió su PC». No hay instalador para macOS; hay que [compilarlo](../README.md#macos-빌드) (instrucciones en coreano).

Cambios de la primera versión (0.1.0):

- Reconocer los adaptadores WireGuard sin importar el nombre del túnel
- Seleccionar primero la dirección de WireGuard
- Usar Direct Network (LAN / VPN) de forma predeterminada, aunque Tailscale esté instalado
- Servir las traducciones de la interfaz web desde tu propio equipo en lugar del servidor del autor original
- Mostrar la versión de TunnelDesk y la versión de TailRemote en la que se basa
- Desactivar la actualización automática original
- Instalarse por separado del TailRemote original y ejecutarse a la vez

## Documentación

El README en coreano es la versión de referencia. Los tres primeros documentos solo están en coreano.

- [Reglas de modificación y proceso de fusión con el proyecto original](../README.md)
- [Registro de cambios en los archivos originales](../core-touchpoints.md)
- [Decisiones de diseño](../decisions/)
- [README original de TailRemote](../../docs/i18n/README.es.md)

## Licencia

[AGPL-3.0](../../LICENSE), igual que el original. Los derechos de autor de TailRemote pertenecen a Lewis Orton y sus colaboradores. TunnelDesk se modifica desde el 2026-12-23. Para los componentes de terceros incluidos, consulta [THIRD_PARTY_LICENSES.md](../../THIRD_PARTY_LICENSES.md).
