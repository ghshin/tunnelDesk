# 원본 수정 기록

원본(TailRemote) 파일을 고친 곳을 모두 적는다. `node custom/scripts/check-touchpoints.mjs`가 이 문서와 코드를 대조한다.

- **상태**: `계획`(아직 코드 없음) 또는 `적용`
- **파일**: 고친 원본 파일을 백틱으로 감싸 쉼표로 나열한다. `계획`일 때는 예상 위치다.
- **제거 조건**: 원본이 같은 기능을 넣으면 내 수정을 지울 수 있게 적는다.

## WG-001 — WireGuard 어댑터 인식

- 상태: 계획
- 파일: `windows/host/DirectNetwork.cpp`
- 이유: 원본은 어댑터 이름, `IF_TYPE_TUNNEL`, `100.64.0.0/10` 주소로 VPN을 판별한다. WireGuard 어댑터는 종류가 53이라서 터널 이름에 `wireguard`나 `wg`가 없으면 VPN으로 분류되지 않는다. macOS는 `utun`을 이미 VPN으로 분류한다.
- 확인: 이름과 무관하게 어댑터 설명이 `WireGuard Tunnel`이면 VPN으로 분류되는 단위 테스트
- 구현 참고: `classifyInterface`는 익명 네임스페이스에 있어 직접 테스트할 수 없다. 판별 함수를 `windows/host/custom/`에 둔다. 새 `.cpp`를 만들면 `windows/CMakeLists.txt`도 기록한다.
- 제거 조건: 원본이 어댑터 설명이나 드라이버로 WireGuard를 판별한다

## WG-002 — WireGuard 주소를 맨 앞에 표시

- 상태: 계획
- 파일: `windows/host/DirectNetwork.cpp`, `macos/Sources/TailRemote/DirectNetwork.swift`
- 이유: 원본은 LAN 주소를 VPN 주소보다 먼저 보여주고 첫 번째 주소를 기본으로 선택한다. 2026-12-23 Windows 실행에서 WireGuard가 `Private`로 표시되고 LAN이 선택되는 것을 확인했다.
- 확인: LAN과 WireGuard가 함께 있을 때 WireGuard 주소가 첫 번째인 단위 테스트
- 제거 조건: 원본에 기본 네트워크를 고르는 설정이 생긴다

## WG-003 — Direct Network를 기본으로 사용

- 상태: 계획
- 파일: `windows/host/DirectNetwork.cpp`, `windows/panel/PanelLayout.cpp`, `macos/Sources/TailRemote/DirectNetwork.swift`, `macos/Sources/TailRemote/UI/HubViewModel.swift`
- 이유: 원본은 Tailscale이 설치돼 있으면 Direct Network를 끈 채 시작한다. 탭은 설치 여부와 무관하게 저장값이 없으면 Tailscale을 먼저 보여준다.
- 확인: 저장된 설정이 없으면 켜지고, 사용자가 끈 설정은 유지되는 단위 테스트
- 구현 참고: 원본 테스트 `windows/tests/test_direct_network.cpp`와 `DirectShortTokenTests.swift`가 지금의 기본값을 확인한다. 원본 함수보다 호출하는 쪽에서 바꾸는 방법을 먼저 검토한다.
- 제거 조건: 원본에 기본 접속 방식을 고르는 설정이 생긴다

## APP-001 — 앱 이름과 버전 표시

- 상태: 계획
- 파일: 미정. 구현을 시작할 때 조사한다.
- 이유: 내 버전과 기반이 된 TailRemote 버전을 함께 보여준다. 내부 식별자와 설정 경로는 바꾸지 않는다.
- 확인: 화면과 상태 명령에 두 버전이 모두 나온다
- 제거 조건: 없음

## APP-002 — 원본 자동 업데이트 끔

- 상태: 계획
- 파일: 미정. 구현을 시작할 때 조사한다.
- 이유: 원본의 업데이트가 내 버전을 덮어쓸 수 있다.
- 확인: 업데이트 확인 요청이 원본 서버로 나가지 않는다
- 제거 조건: 없음

## APP-003 — 접속 화면 번역을 내 호스트에서 제공

- 상태: 계획
- 파일: `web/i18n.js`, `scripts/minify-web.py`. 호스트의 정적 파일 제공 코드는 구현을 시작할 때 조사한다.
- 이유: 원본은 영어만 내장하고 나머지 언어는 `dl.tailremote.com`에서 받는다. 번역을 고쳐도 반영되지 않고, 인터넷이 없는 내부망에서는 영어로만 나온다.
- 확인: 한국어 브라우저로 접속하면 번역 파일을 호스트에서 받고, 원본 서버로 요청이 나가지 않는다
- 구현 참고: `minify-web.py`는 배포 묶음에서 `i18n/`을 빼고 이를 검사한다. 원본의 9개 언어는 유지하고, 내가 추가하는 문구는 한국어와 영어만 관리한다.
- 제거 조건: 원본이 번역 파일을 호스트에서 제공한다
