<img src="../assets/icon.svg" width="96" height="96" alt="TunnelDesk" />

# TunnelDesk

[한국어](../../.github/README.md) · [English](README.en.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [Deutsch](README.de.md) · **Français** · [Español](README.es.md) · [Português](README.pt.md)

TunnelDesk est un projet de bureau à distance basé sur [TailRemote](https://github.com/LewisOrton/tailremote), conçu pour utiliser **par défaut votre réseau privé WireGuard**. Il vise les hôtes Windows et macOS.

> [!IMPORTANT]
> Ce projet n'est pas une version officielle de TailRemote et n'est affilié ni à son auteur ni au projet WireGuard.

## État actuel

La dernière version, 0.2.0, est basée sur TailRemote v2.6.0. **Le programme d'installation pour Windows est disponible dans [Releases](https://github.com/ghshin/tunnelDesk/releases).** Il n'est pas signé, Windows peut donc afficher l'avertissement « Windows a protégé votre ordinateur ». Il n'y a pas de programme d'installation pour macOS ; il faut le [compiler vous-même](../README.md#macos-빌드) (instructions en coréen).

Différences avec TailRemote :

- Reconnaître les adaptateurs WireGuard quel que soit le nom du tunnel
- Sélectionner en priorité l'adresse WireGuard
- Utiliser Direct Network (LAN / VPN) par défaut, même si Tailscale est installé
- Fournir les traductions de l'interface web depuis votre propre hôte plutôt que depuis le serveur de l'auteur d'origine
- Afficher la version de TunnelDesk et celle de TailRemote sur laquelle elle est basée
- Désactiver la mise à jour automatique d'origine
- S'installer séparément du TailRemote d'origine et fonctionner en même temps
- Conserver la connexion établie avec le code d'accès après le redémarrage du navigateur ou de l'hôte
- Verrouiller automatiquement l'hôte à la fin de la connexion (Windows, désactivé par défaut)

## Documentation

Le README coréen fait référence. Les trois premiers documents ci-dessous n'existent qu'en coréen.

- [Règles de modification et procédure de fusion avec l'amont](../README.md)
- [Registre des modifications des fichiers d'origine](../core-touchpoints.md)
- [Décisions de conception](../decisions/)
- [README d'origine de TailRemote](../../docs/i18n/README.fr.md)

## Licence

[AGPL-3.0](../../LICENSE), comme l'original. Les droits d'auteur de TailRemote appartiennent à Lewis Orton et à ses contributeurs. TunnelDesk est modifié depuis le 2026-12-23. Pour les composants tiers inclus, consultez [THIRD_PARTY_LICENSES.md](../../THIRD_PARTY_LICENSES.md).
