<img src="../custom/assets/icon.svg" width="96" height="96" alt="TunnelDesk" />

# TunnelDesk

**한국어** · [English](../custom/i18n/README.en.md) · [简体中文](../custom/i18n/README.zh-CN.md) · [繁體中文](../custom/i18n/README.zh-TW.md) · [日本語](../custom/i18n/README.ja.md) · [Deutsch](../custom/i18n/README.de.md) · [Français](../custom/i18n/README.fr.md) · [Español](../custom/i18n/README.es.md) · [Português](../custom/i18n/README.pt.md)

[TailRemote](https://github.com/LewisOrton/tailremote)를 바탕으로 **WireGuard 내부망 접속을 기본**으로 바꾸는 원격 데스크톱 프로젝트입니다. Windows와 macOS 호스트를 대상으로 합니다.

> [!IMPORTANT]
> TailRemote의 공식 버전이 아니며 원작자와 관련이 없습니다. WireGuard 프로젝트와도 관련이 없습니다.

## 현재 상태

최신 버전 0.2.0은 TailRemote v2.6.0을 바탕으로 합니다. **Windows 설치 파일은 [Releases](https://github.com/ghshin/tunnelDesk/releases)에서 받습니다.** 코드 서명이 없어 "Windows의 PC 보호" 창이 나올 수 있습니다. macOS용 설치 파일은 없으며 [직접 빌드](../custom/README.md#macos-빌드)해야 합니다.

TailRemote와 다른 점:

- 터널 이름과 상관없이 WireGuard 어댑터 인식
- WireGuard 주소를 먼저 선택
- Tailscale이 설치돼 있어도 Direct Network(LAN / VPN)를 기본으로 사용
- 접속 화면의 번역 파일을 원작자 서버 대신 내 호스트에서 제공
- TunnelDesk 버전과 기반이 된 TailRemote 버전을 함께 표시
- 원본 자동 업데이트 끔
- 원본 TailRemote와 따로 설치하고 동시에 실행
- 브라우저나 호스트를 다시 켜도 접속 코드로 한 로그인을 유지
- 접속이 끝나면 호스트를 자동으로 잠그는 기능(Windows, 기본 꺼짐)

## 문서

- [수정 규칙과 원본 병합 절차](../custom/README.md)
- [원본 수정 기록](../custom/core-touchpoints.md)
- [설계 결정](../custom/decisions/)
- [원본 TailRemote README](../docs/i18n/README.ko.md)

## 라이선스

원본과 같은 [AGPL-3.0](../LICENSE)입니다. TailRemote의 저작권은 Lewis Orton과 해당 기여자에게 있으며, TunnelDesk는 2026-12-23부터 수정했습니다. 포함된 외부 구성 요소는 [THIRD_PARTY_LICENSES.md](../THIRD_PARTY_LICENSES.md)를 참고하세요.
