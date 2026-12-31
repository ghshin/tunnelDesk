# 레퍼런스 저장소 검토

병합하지 않고 아이디어만 참고한다. 다음 검토는 아래 커밋 이후만 본다. 코드를 가져오면 출처와 저작권 표시를 남긴다. cokactail 두 저장소는 AGPL-3.0, tailnet-desk는 GPL-3.0-only다. GPL-3.0 코드는 AGPL-3.0과 결합할 수 있지만(GPLv3 13조) 가져온 부분은 GPL-3.0으로 남는다.

| 저장소 | 마지막 확인 커밋 | 확인 날짜 |
|---|---|---|
| [kstost/cokactail](https://github.com/kstost/cokactail) | `5ccc0c6d822233d9c9eec781a9400438c83714d3` (v1.3.6) | 2026-12-23 |
| [kstost/cokactail-viewer](https://github.com/kstost/cokactail-viewer) | `2adb4be01f42d0b1ad82ef227162d65c2c1d0409` | 2026-12-23 |
| [shrimpdev-win/tailnet-desk](https://github.com/shrimpdev-win/tailnet-desk) | `eb054e1db4cf14300316c9e3b409fb1829ae2dfd` (v1.4.3) | 2026-12-29 |

tailnet-desk의 새 릴리스는 `Reference Watch`가 매주 이슈로 알린다. 위 표의 버전이 알림의 기준이므로 검토를 마치면 커밋과 버전을 함께 바꾼다.

## 고르는 기준

하나라도 해당하면 우리 코드와 대조한다. 나머지는 건너뛴다.

1. 보안: 상대가 고친 취약점이 우리에게도 있을 수 있다.
2. 버그: 같은 운영체제 기능을 쓰는 곳의 문제다. 예: 클립보드, 키가 눌린 채 남는 문제.
3. 기능: 실제로 자주 쓸 기능이다.

## 아이디어

| 아이디어 | 출처 | 판단 | 이유 |
|---|---|---|---|
| 시스템 단축키를 가로채 호스트로 전달 | cokactail-viewer | 채택 ([tunnelDesk-viewer](https://github.com/ghshin/tunnelDesk-viewer)) | 브라우저와 HTTP로는 해결되지 않는다 |
| 앱이 클립보드를 직접 연결 | cokactail-viewer | 채택 ([tunnelDesk-viewer](https://github.com/ghshin/tunnelDesk-viewer)) | HTTP에서 막히는 브라우저 API를 대신한다 |
| 원본 자동 업데이트 제거 | cokactail | 채택 (APP-002) | 내 버전을 덮어쓰는 것을 막는다 |
| 접속 기록 | cokactail | 보류 | 유용하지만 첫 버전 범위가 아니다 |
| 원격 비밀번호 필수 | cokactail | 보류 | 서버와 웹 여러 곳을 고쳐야 해 병합 부담이 크다 |
| 재부팅 후 로그인 창 접속 | cokactail | 보류 | macOS 전용이고 작성자도 실험적 기능으로 안내한다 |
| LAN / VPN 모드 차단 | cokactail | 제외 | WireGuard 접속에 쓰는 모드다 |
| Windows·Linux 코드 삭제와 전체 이름 변경 | cokactail | 제외 | 원본 병합 충돌이 크게 늘어난다 |
| 여러 모니터를 창으로 나눠 동시에 보기 | tailnet-desk | 채택 ([tunnelDesk-viewer](https://github.com/ghshin/tunnelDesk-viewer), Windows용) | 호스트가 같은 뷰어의 세션을 여러 개 허용해 viewer만 고쳤다. 코드는 가져오지 않았다. 두 화면, 키, 소리를 실제 접속으로 확인했다 |
| 끌어 옮길 때 창 맞춤 방지 | tailnet-desk `edge_snap.rs` | 추천 (Windows), 결정 전 | 마우스를 누르는 동안만 `SPI_SETDOCKMOVING`을 끄고 되돌린다. Windows 11은 `uiParam`에도 값을 넣어야 다시 켜진다 |
| 연결이 끊기면 자동 잠금 | tailnet-desk | 추천 (기본 꺼짐), 결정 전 | 잠깐 끊긴 경우를 위해 대기 시간이 필요하다. 잠금 화면 접속이 안 되는 PC에서는 다시 들어가지 못할 수 있다 |
| 호스트 모니터 가리기 | tailnet-desk `curtain.rs` | 보류 | 캡처에서 빠지는 검은 창(`WDA_EXCLUDEFROMCAPTURE`)으로 만든다. 실패하면 화면이 노출되므로 시험이 많이 필요하다 |
| 접속 기록과 접속 알림 | tailnet-desk, cokactail | 보류 | 위의 접속 기록과 같은 항목이다 |
| 기기별 로그인과 차단 | tailnet-desk | 보류 | 원본 v2.6.0에 호스트 화면에서 승인하고 기기마다 다른 로그인을 주는 기능이 들어왔다. 접속 코드로 한 로그인은 기기 하나만 끊을 수 없다(APP-010) |
| OTP, 태그 규칙, 자체 TLS와 지문 고정 | tailnet-desk | 제외 | 혼자 쓰고 WireGuard가 기기 인증과 암호화를 맡는다. 여러 사람이 쓰면 다시 검토한다 |
| Rust 코드 병합 | tailnet-desk | 제외 | 공통 이력이 없고 언어, 통신 방식이 다르며 Tailscale 주소만 허용한다 |
