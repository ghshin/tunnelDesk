# 레퍼런스 저장소 검토

병합하지 않고 아이디어만 참고한다. 다음 검토는 아래 커밋 이후만 본다. 코드를 가져오면 출처와 저작권 표시를 남긴다(둘 다 AGPL-3.0).

| 저장소 | 마지막 확인 커밋 | 확인 날짜 |
|---|---|---|
| [kstost/cokactail](https://github.com/kstost/cokactail) | `5ccc0c6d822233d9c9eec781a9400438c83714d3` (v1.3.6) | 2026-12-23 |
| [kstost/cokactail-viewer](https://github.com/kstost/cokactail-viewer) | `2adb4be01f42d0b1ad82ef227162d65c2c1d0409` | 2026-12-23 |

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
