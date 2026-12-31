# 원본 수정 기록

원본(TailRemote) 파일을 고친 곳을 모두 적는다. `node custom/scripts/check-touchpoints.mjs`가 이 문서와 코드를 대조한다.

- **상태**: `계획`(아직 코드 없음) 또는 `적용`
- **파일**: 고친 원본 파일을 백틱으로 감싸 쉼표로 나열한다. `계획`일 때는 예상 위치다.
- **남은 일**: 아직 고치지 않은 곳. 끝나면 `파일`로 옮긴다.
- **제거 조건**: 원본이 같은 기능을 넣으면 내 수정을 지울 수 있게 적는다.

## WG-001 — WireGuard 어댑터 인식

- 상태: 적용
- 파일: `windows/host/DirectNetwork.cpp`
- 이유: 원본은 어댑터 이름, `IF_TYPE_TUNNEL`, `100.64.0.0/10` 주소로 VPN을 판별한다. WireGuard 어댑터는 종류가 53이라서 터널 이름에 `wireguard`나 `wg`가 없으면 VPN으로 분류되지 않는다. macOS는 `utun`을 이미 VPN으로 분류한다.
- 확인: 이름과 무관하게 어댑터 설명이 `WireGuard Tunnel`이면 VPN으로 분류되는 단위 테스트
- 구현 참고: 판별 함수는 `windows/host/custom/TunnelDesk.h`에 있다. NordLynx처럼 WireGuard를 쓰는 다른 VPN은 설명이 달라서 포함하지 않는다.
- 제거 조건: 원본이 어댑터 설명이나 드라이버로 WireGuard를 판별한다

## WG-002 — WireGuard 주소를 맨 앞에 표시

- 상태: 적용
- 파일: `windows/host/DirectNetwork.cpp`, `windows/host/Host.cpp`, `windows/panel/PanelActions.cpp`, `windows/panel/PanelLayout.cpp`, `macos/Sources/TailRemote/DirectNetwork.swift`, `macos/Sources/TailRemote/DirectNetworkBonjour.swift`
- 이유: 원본은 LAN 주소를 VPN 주소보다 먼저 보여주고 첫 번째 주소를 기본으로 선택한다. 2026-12-23 Windows 실행에서 WireGuard가 `Private`로 표시되고 LAN이 선택되는 것을 확인했다.
- 확인: LAN과 WireGuard가 함께 있을 때 WireGuard 주소가 첫 번째인 단위 테스트
- 구현 참고: mDNS는 원본에서 첫 번째 주소를 알린다. WireGuard가 첫 번째가 되면 LAN 기기의 자동 검색이 깨지므로 `Host.cpp`에서 LAN 주소를 따로 고른다. 이름으로 접속한 기기의 영상 연결 주소도 같다. 앱에서 고른 주소는 순서가 바뀌어도 유지한다. macOS 이름(`utun`)만으로는 WireGuard와 다른 VPN을 구분할 수 없어 Tailscale 대역을 뺀 VPN을 먼저 둔다.
- 제거 조건: 원본에 기본 네트워크를 고르는 설정이 생긴다

## WG-003 — Direct Network를 기본으로 사용

- 상태: 적용
- 파일: `windows/host/DirectNetwork.cpp`, `windows/host/SettingsStore.cpp`, `windows/panel/PanelLayout.cpp`, `macos/Sources/TailRemote/DirectNetwork.swift`, `macos/Sources/TailRemote/UI/HubViewModel.swift`
- 이유: 원본은 Tailscale이 설치돼 있으면 Direct Network를 끈 채 시작한다. 탭은 설치 여부와 무관하게 저장값이 없으면 Tailscale을 먼저 보여준다.
- 확인: 저장된 설정이 없으면 켜지고, 사용자가 끈 설정은 유지되는 단위 테스트
- 구현 참고: 원본 테스트가 `parseDirectConfig`의 기본값을 확인하므로 그 함수는 두고 호출하는 쪽만 바꿨다. 설정 파일이 있는데 읽지 못하면 켜지 않고, 원본이 시작할 때 만드는 `deviceId`도 저장하지 않는다. 저장하면 접속 코드가 지워지고 꺼진 상태가 파일에 남는다. v2.6.0부터는 `deviceId`가 없으면 직접 연결을 켤 수 없어서, 이때는 앱이 끝날 때까지만 쓰는 번호를 만든다. 직접 연결 설정을 저장할 때까지는 실행할 때마다 번호가 바뀐다. macOS의 `direct-identity.json`도 같은 함수로 읽으므로, 깨졌을 때 새로 만들 수 있게 이 파일은 제외한다.
- 알려진 한계: 설치 프로그램 없이 실행하면 방화벽 규칙이 자동으로 생기지 않고 오류도 표시되지 않는다. 접속이 안 되면 앱에서 직접 연결을 껐다가 다시 켜고 관리자 권한을 허용한다. macOS는 직접 연결 탭이 열려 있고 Tailscale에 한 번도 연결되지 않았으면 Tailscale에 자동으로 다시 연결하지 않는다(v2.6.0부터). Tailscale 탭을 열면 연결한다.
- 제거 조건: 원본에 기본 접속 방식을 고르는 설정이 생긴다

## APP-001 — 앱 이름과 버전 표시

- 상태: 적용
- 파일: `windows/CMakeLists.txt`, `windows/host/cli/CliStatus.cpp`, `windows/panel/PanelLayout.cpp`, `macos/Sources/TailRemote/CLI.swift`, `macos/Sources/TailRemote/UI/MainWindow.swift`
- 이유: 내 버전과 기반이 된 TailRemote 버전을 함께 보여준다.
- 확인: 화면과 상태 명령에 두 버전이 모두 나온다
- 구현 참고: 앱 하단에 내 버전, 마우스를 올리거나 누르면 두 버전이 나온다. `windows/CMakeLists.txt`는 `windows/host/custom/custom.cmake`를 불러오기만 한다. 이름, 설정 경로, 포트는 저장소에서 고치지 않고 빌드할 때 바꾼다([결정 0003](decisions/0003-side-by-side-with-tailremote.md)).
- 제거 조건: 없음

## APP-002 — 원본 자동 업데이트 끔

- 상태: 적용
- 파일: `windows/host/cli/Cli.cpp`, `windows/host/updater/Updater.cpp`, `windows/panel/PanelDialogs.cpp`, `macos/Sources/TailRemote/Updater.swift`
- 이유: 원본의 업데이트가 내 버전을 덮어쓸 수 있다.
- 확인: 업데이트 확인 요청이 원본 서버로 나가지 않는다
- 구현 참고: 가상 디스플레이 드라이버를 설치할 때는 드라이버 주소를 확인하려고 원본 서버에 접속한다. 앱 업데이트가 아니므로 그대로 둔다. macOS는 앱이 쓰는 공용 인스턴스만 막아 원본의 업데이트 테스트는 그대로 동작한다.
- 제거 조건: 없음

## APP-003 — 접속 화면 번역을 내 호스트에서 제공

- 상태: 적용
- 파일: `web/i18n.js`, `scripts/minify-web.py`, `macos/Sources/TailRemote/Server.swift`
- 이유: 원본은 영어만 내장하고 나머지 언어는 `dl.tailremote.com`에서 받는다. 번역을 고쳐도 반영되지 않고, 인터넷이 없는 내부망에서는 영어로만 나온다.
- 확인: 한국어 브라우저로 접속하면 번역 파일을 호스트에서 받고, 원본 서버로 요청이 나가지 않는다
- 구현 참고: `minify-web.py`는 배포 묶음에 번역 파일을 남긴다. 원본의 9개 언어는 유지하고, 내가 추가하는 문구는 한국어와 영어만 관리한다.
- 제거 조건: 원본이 번역 파일을 호스트에서 제공한다

## APP-005 — 앱 아이콘

- 상태: 적용
- 파일: `macos/Sources/TailRemote/App.swift`
- 이유: 원본과 함께 설치하므로 아이콘으로 구분할 수 있어야 한다.
- 확인: 바꿔 넣을 파일이 있는지 확인하는 테스트. 모양은 직접 확인한다.
- 구현 참고: Windows, macOS, 웹 아이콘은 저장소의 원본 파일을 고치지 않고 빌드할 때 `custom/assets/`의 파일로 바꾼다. 메뉴 막대 아이콘은 원본이 코드로 그려서 호출 한 줄만 바꿨다. 모양을 바꾸려면 `custom/assets/icon.svg`를 고치고 `uv run custom/scripts/make-icons.py custom/assets`를 실행한다.
- 제거 조건: 없음

## APP-006 — 설치 프로그램의 버전과 링크

- 상태: 적용
- 파일: `windows/installer/Installer.cpp`
- 이유: 설치 화면과 앱 목록에 원본 버전이 내 버전처럼 나온다. 개인정보 링크는 원본 서비스의 안내라서 내 배포본에 맞지 않아 숨긴다.
- 확인: GitHub Actions에서 설치한 뒤 앱 목록의 이름과 버전을 확인한다(`custom/scripts/test-installer.ps1`)
- 구현 참고: 설치 파일은 원본의 `windows/release.ps1`을 복사본에서 실행해 만들므로 이름과 설치 위치는 [결정 0003](decisions/0003-side-by-side-with-tailremote.md)의 규칙으로 바뀐다.
- 제거 조건: 없음

## APP-007 — 제거할 때 앱 파일을 바로 지움

- 상태: 적용
- 파일: `windows/installer/InstallerCore.cpp`
- 이유: 원본은 앱 파일을 지우는 PowerShell을 `DETACHED_PROCESS`로 시작하는데, 그러면 아무것도 지우지 않고 끝난다. 파일은 재부팅 후 삭제 예약으로만 지워진다. 그래서 재부팅하지 않고 다시 설치하면 다음 부팅 때 새 앱이 지워지고, 원격으로만 쓰는 PC는 접속할 수 없게 된다.
- 확인: GitHub Actions에서 제거한 뒤 설치 폴더와 삭제 예약이 남지 않는지 확인한다(`custom/scripts/test-installer.ps1`)
- 구현 참고: 원본의 단위 테스트는 `CREATE_NO_WINDOW`로만 실행해 이 문제를 잡지 못한다. 재부팅 후 삭제는 정리 작업을 시작하지 못했을 때만 예약한다. 정리 작업이 시작된 뒤 삭제에 실패하면 파일이 남을 수 있다. v2.5.1에도 같은 문제가 있다.
- 제거 조건: 원본이 예약을 남기지 않거나 설치할 때 취소한다

## APP-009 — 접속이 끝나면 자동 잠금 (Windows)

- 상태: 적용
- 파일: `windows/host/Host.cpp`, `windows/host/cli/Cli.cpp`
- 이유: 원격으로 잠금을 풀고 쓰다가 접속이 끝나면 호스트가 열린 채 남아 옆 사람이 쓸 수 있다.
- 확인: 연결된 적이 없거나 10초 안에 다시 접속하면 잠그지 않는 단위 테스트. 실제 잠금은 서비스로 설치한 PC에서 직접 확인한다
- 구현 참고: 기본은 꺼짐이고 `tunneldesk auto-lock on`으로 켠다. 화면에 넣으면 원본의 여러 파일과 번역을 고쳐야 해서 명령만 둔다. 코드는 `windows/host/custom/AutoLock.h`에 있다. 로그인 전 접속(Windows 서비스)이 없으면 잠긴 PC에 다시 들어갈 수 없으므로 켜지지 않고, 켠 뒤에 서비스를 지워도 잠그지 않는다.
- 알려진 한계: 10초는 호스트가 끊긴 것을 안 때부터 센다. 갑자기 끊기면 알아차리는 데 8초에서 30초쯤 걸린다. 접속 중이나 대기 중에 호스트가 다시 시작되거나 멈추면 잠그지 않는다. 서비스가 등록돼 있어도 실행 중이 아니면 동작하지 않는다. 명령과 호스트가 같은 순간에 설정을 저장하면 한쪽이 사라질 수 있다.
- 제거 조건: 원본에 같은 설정이 생긴다

## APP-010 — 접속 코드로 한 로그인을 유지

- 상태: 적용
- 파일: `windows/host/direct/DirectAuth.h`, `windows/host/direct/DirectAuth.cpp`, `windows/host/SettingsStore.cpp`, `macos/Sources/TailRemote/ServerDirectAuth.swift`, `tests/windows/test_http_contract.py`, `macos/Tests/HostHTTPServerTests/Direct/UnifiedAuthTests.swift`
- 이유: 원본 v2.6.0은 쿠키에 기간을 두지 않고 로그인을 메모리에만 두어, viewer나 호스트를 다시 켤 때마다 접속 코드를 넣어야 한다. v2.5.1까지는 1년 유지됐다. **항상 신뢰**로 승인한 HTTP 로그인도 브라우저를 끄면 풀린다.
- 확인: 저장한 로그인을 다시 읽고, 접속 코드를 바꾸면 모두 풀리는 테스트(`tests/custom/test_code_login_http.py`, 단위 테스트)
- 구현 참고: 쿠키와 접속 코드를 묶은 해시만 저장한다. 코드를 바꾸면 해시가 달라져 예전 로그인이 저절로 풀리므로 따로 지우지 않는다. 최근 32개만 둔다. Windows는 설정 폴더의 `code-logins.txt`, macOS는 `settings.json`의 `directCodeLogins`에 저장한다. HTTPS로 한 로그인은 원본 그대로 둔다.
- 알려진 한계: 확실히 로그아웃시키려면 접속 코드를 바꾼다. 접속 코드로 로그인한 기기가 모두 풀리고, 기기 하나만 고를 수는 없다. 직접 연결을 껐다 켜거나, 승인 창에서 거부한 뒤 호스트를 다시 시작하면 예전 로그인이 다시 통한다. **항상 신뢰**로 승인한 기기는 두 운영체제 모두 코드를 바꿔도 남으며(원본 동작), `direct revoke` 명령으로 지운다. 1년은 브라우저가 지키는 기간이고 호스트는 만료를 검사하지 않는다. 같은 기기가 로그인을 32번 되풀이하면 다른 기기의 기록이 밀려난다.
- 제거 조건: 원본이 로그인을 유지하는 설정을 넣는다
