[TailRemote](https://github.com/LewisOrton/tailremote) v2.6.0을 병합하고, 로그인 유지와 자동 잠금을 더했습니다. TailRemote, WireGuard 프로젝트의 공식 배포판이 아니며 관련이 없습니다.

## 설치 (Windows 11 x64)

1. 아래 `TunnelDesk-0.2.0-windows-x64-setup.exe`를 받아 실행합니다. 0.1.0을 쓰고 있으면 그 위에 설치합니다.
2. 코드 서명이 없어 "Windows의 PC 보호" 창이 나올 수 있습니다. `추가 정보` → `실행`을 누르세요.
3. 다른 기기의 브라우저에서 `http://<이 PC의 WireGuard 주소>:7445`로 접속합니다. **0.1.0에서 올렸으면 처음 한 번은 접속 코드를 다시 넣습니다.**

macOS용 설치 파일은 없습니다. [빌드 방법](https://github.com/ghshin/tunnelDesk/blob/tunneldesk-v0.2.0/custom/README.md)을 보고 직접 빌드하세요. macOS의 0.2.0은 자동 테스트만 통과했고 실제 접속은 아직 확인하지 않았습니다.

## 새로운 점

- **로그인 유지:** 브라우저나 호스트를 다시 켜도 접속 코드를 다시 묻지 않습니다. 접속 코드를 바꾸면 코드로 한 로그인이 모두 풀립니다.
- **자동 잠금 (Windows, 기본 꺼짐):** 접속이 끝나고 10초 안에 다시 접속하지 않으면 호스트를 잠급니다. 로그인 전 접속용 Windows 서비스가 있어야 켤 수 있습니다. PowerShell에서 켜고, 끌 때는 `off`를 넣습니다.

  ```powershell
  & "$env:ProgramFiles\TunnelDesk\tunneldesk.com" auto-lock on
  ```

TailRemote v2.6.0에서 온 것:

- 화면 내용과 회선에 맞춰 화질을 조절합니다.
- 로그인하지 않은 기기가 접속하면 호스트 화면에서 승인하거나 거부할 수 있습니다.
- 접속 화면 위쪽 막대를 좌우로 옮길 수 있습니다.
- 회전한 모니터와 HEVC 해상도 변경 문제를 고쳤습니다.

## 알아 둘 점

- WireGuard 접속은 HTTP를 쓰고, 암호화는 WireGuard가 맡습니다. 포트 7445를 인터넷에 직접 열지 마세요.
- 연결이 갑자기 끊기면 호스트가 알아차릴 때까지 시간이 걸려 자동 잠금이 최대 40초쯤 걸립니다. 접속 중에 호스트가 다시 시작되면 잠그지 않습니다.
- 호스트 화면에서 **항상 신뢰**로 승인한 기기는 접속 코드를 바꿔도 남습니다. `direct revoke` 명령으로 지웁니다.
- `Alt+Tab` 같은 시스템 단축키까지 원격으로 보내려면 [TunnelDesk Viewer](https://github.com/ghshin/tunnelDesk-viewer/releases)를 씁니다.

라이선스는 AGPL-3.0이며, 이 릴리스의 소스는 `tunneldesk-v0.2.0` 태그입니다.
