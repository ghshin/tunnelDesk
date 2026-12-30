[TailRemote](https://github.com/LewisOrton/tailremote) v2.5.1을 바탕으로 WireGuard 내부망 접속을 기본으로 바꾼 첫 릴리스입니다. TailRemote, WireGuard 프로젝트의 공식 배포판이 아니며 관련이 없습니다.

## 설치 (Windows 11 x64)

1. 아래 `TunnelDesk-0.1.0-windows-x64-setup.exe`를 받아 실행합니다.
2. 코드 서명이 없어 "Windows의 PC 보호" 창이 나올 수 있습니다. `추가 정보` → `실행`을 누르세요.
3. 다른 기기의 브라우저에서 `http://<이 PC의 WireGuard 주소>:7445`로 접속합니다.

macOS용 설치 파일은 없습니다. [빌드 방법](https://github.com/ghshin/tunnelDesk/blob/tunneldesk-v0.1.0/custom/README.md)을 보고 직접 빌드하세요.

## TailRemote와 다른 점

- WireGuard 내부망 주소를 먼저 고릅니다.
- 이름, 포트, 설정 폴더가 달라 원본 TailRemote와 함께 설치할 수 있습니다.
- 원본의 자동 업데이트를 끕니다. 새 버전은 이 페이지에서 직접 받습니다.
- 제거할 때 앱 파일이 재부팅 전까지 남던 문제를 고쳤습니다.

## 알아 둘 점

- WireGuard 접속은 HTTP를 쓰고, 암호화는 WireGuard가 맡습니다. 포트 7445를 인터넷에 직접 열지 마세요.
- `Alt+Tab` 같은 시스템 단축키까지 원격으로 보내려면 [TunnelDesk Viewer](https://github.com/ghshin/tunnelDesk-viewer)를 씁니다. 아직 개발 중입니다.

라이선스는 AGPL-3.0이며, 이 릴리스의 소스는 `tunneldesk-v0.1.0` 태그입니다.
