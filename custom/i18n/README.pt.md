<img src="../assets/icon.svg" width="96" height="96" alt="TunnelDesk" />

# TunnelDesk

[한국어](../../.github/README.md) · [English](README.en.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · [Español](README.es.md) · **Português**

TunnelDesk é um projeto de área de trabalho remota baseado no [TailRemote](https://github.com/LewisOrton/tailremote), criado para usar **por padrão a sua rede privada WireGuard**. É voltado a hosts Windows e macOS.

> [!IMPORTANT]
> Esta não é uma versão oficial do TailRemote e não tem vínculo com o autor original nem com o projeto WireGuard.

## Estado atual

A versão mais recente, 0.2.0, é baseada no TailRemote v2.6.0. **O instalador para Windows está em [Releases](https://github.com/ghshin/tunnelDesk/releases).** Ele não tem assinatura de código, por isso o Windows pode mostrar o aviso "O Windows protegeu o computador". Não há instalador para macOS; é preciso [compilar por conta própria](../README.md#macos-빌드) (instruções em coreano).

Diferenças em relação ao TailRemote:

- Reconhecer adaptadores WireGuard independentemente do nome do túnel
- Selecionar primeiro o endereço WireGuard
- Usar o Direct Network (LAN / VPN) por padrão, mesmo com o Tailscale instalado
- Fornecer as traduções da interface web a partir do seu próprio host, em vez do servidor do autor original
- Mostrar a versão do TunnelDesk e a versão do TailRemote em que ela se baseia
- Desativar a atualização automática original
- Instalar separadamente do TailRemote original e executar ao mesmo tempo
- Manter o login feito com o código de acesso após reiniciar o navegador ou o host
- Bloquear automaticamente o host quando a conexão termina (Windows, desativado por padrão)

## Documentação

O README em coreano é a versão de referência. Os três primeiros documentos abaixo existem apenas em coreano.

- [Regras de modificação e processo de merge com o projeto original](../README.md)
- [Registro de alterações nos arquivos originais](../core-touchpoints.md)
- [Decisões de design](../decisions/)
- [README original do TailRemote](../../docs/i18n/README.pt.md)

## Licença

[AGPL-3.0](../../LICENSE), a mesma do original. Os direitos autorais do TailRemote pertencem a Lewis Orton e seus colaboradores. O TunnelDesk vem sendo modificado desde 2026-12-23. Para os componentes de terceiros incluídos, consulte [THIRD_PARTY_LICENSES.md](../../THIRD_PARTY_LICENSES.md).
