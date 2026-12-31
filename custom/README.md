# TunnelDesk

[TailRemote](https://github.com/LewisOrton/tailremote)를 코어로 삼아 WireGuard 내부망 접속을 기본으로 바꾼 수정 버전이다. TailRemote의 공식 버전이 아니며 원작자와 관련이 없다. 2026-12-23부터 수정했고, 라이선스는 원본과 같은 AGPL-3.0이다.

## 저장소 역할

| 저장소 | 역할 | 반영 방식 |
|---|---|---|
| `LewisOrton/tailremote` | 코어 | 릴리스 태그를 3일 뒤 `git merge`. 보안 수정은 즉시 |
| `kstost/cokactail`, `kstost/cokactail-viewer`, `shrimpdev-win/tailnet-desk` | 아이디어 참고 | 병합하지 않음. [references/ideas.md](references/ideas.md)에 검토 결과만 기록 |

## 브랜치

| 브랜치 | 용도 |
|---|---|
| `upstream-main` | 병합한 원본 릴리스. 직접 수정하지 않는다 |
| `main` | 내 버전 |
| `feat/*` | 내 기능 |
| `sync/vX.Y.Z` | 원본 병합 작업. 확인 후 `main`에 합친다 |

## 수정 규칙

1. 새 코드는 아래 폴더의 새 파일에 쓴다. 원본 파일에는 호출만 추가한다.
   - `windows/host/custom/`
   - `macos/Sources/TailRemote/Custom/`
   - `web/custom/`
   - `.github/workflows/custom-*.yml`
   - `.github/README.md`: GitHub 첫 화면. 루트 `README.md`는 원본 것이므로 고치지 않는다. 한국어가 기준이며, 내용을 바꾸면 `custom/i18n/`의 8개 번역도 함께 고친다
   - 테스트: `windows/tests/custom/`, `macos/Tests/HostHTTPServerTests/Custom/`, `tests/custom/`
2. 원본 파일을 고치면 그 자리에 `CUSTOM(WG-001)`처럼 표시하고 [core-touchpoints.md](core-touchpoints.md)에 기록한다.
3. 원본 파일을 지우거나 이름을 바꾸지 않는다. 쓰지 않는 `linux/`도 그대로 둔다.
4. 수정마다 테스트를 둔다. 충돌 없이 병합돼도 동작이 깨질 수 있기 때문이다.

## 커밋 전 검사

```bash
node --test custom/scripts/*.test.mjs
node custom/scripts/check-touchpoints.mjs
node --test tests/*.test.mjs tests/custom/*.test.mjs
python scripts/minify-web.py --check
```

## Windows 빌드

```powershell
pwsh custom/scripts/build-windows.ps1 -Tests
```

`dist\tunneldesk\output\build-x64\Release\TunnelDesk.exe`가 생긴다. 빌드할 때 소스 복사본에서 이름과 포트를 바꾸므로 원본 TailRemote와 함께 실행할 수 있다([결정 0003](decisions/0003-side-by-side-with-tailremote.md)). 저장소의 소스에는 `TailRemote`라는 이름이 그대로 있는 것이 정상이다. 원본에서 가져온 코드에 `TunnelDesk`로 직접 고쳐 쓰지 않는다.

- 빌드하기 전에 이 폴더에서 실행한 TunnelDesk를 종료한다. 실행 중이면 파일을 바꾸지 못한다.
- `-Tests`는 단위 테스트까지 실행한다. `test_tunneldesk`는 이름을 바꾼 복사본에서만 통과한다. HTTP 테스트는 따로 실행한다.

  ```bash
  HOST='C:\절대\경로\dist\tunneldesk\output\build-x64\Release\tunneldesk-http-test.exe'
  python dist/tunneldesk/source/tests/windows/test_http_contract.py --host "$HOST"
  python dist/tunneldesk/source/tests/custom/test_i18n_http.py --host "$HOST"
  python dist/tunneldesk/source/tests/custom/test_code_login_http.py --host "$HOST"
  ```
- 설치 파일은 `-Package`를 붙이면 `dist\tunneldesk\package\TunnelDesk-<버전>-windows-x64-setup.exe`로 만들어진다. Python 3이나 [uv](https://docs.astral.sh/uv/)가 필요하다. Release 폴더의 `TunnelDesk.Setup.exe`는 내용이 빈 껍데기이므로 쓰지 않는다.
- 설치하면 실행 중인 TunnelDesk를 끝내고 `C:\Program Files\TunnelDesk`에 설치한다. 로그인 전 접속(Windows 서비스)은 설치 화면에서 끌 수 있다.
- 설치 파일에 서명이 없어 처음 실행할 때 "Windows의 PC 보호" 창이 나올 수 있다.
- 실제 설치와 제거는 GitHub Actions에서 `test-installer.ps1`로 시험한다. 내 컴퓨터에서는 실행되지 않는다.
- `windows/build.ps1`을 직접 실행하면 원본 이름과 설정을 쓰는 앱이 만들어지므로 비교할 때만 쓴다.

## 자동 잠금 (Windows 호스트)

마지막 원격 접속이 끝나고 10초가 지나면 Windows를 잠근다. 기본은 꺼져 있고, 그 안에 다시 접속하면 잠그지 않는다. 네트워크가 갑자기 끊기면 호스트가 알아차리는 시간이 더해져 20~40초쯤 걸릴 수 있다.

```powershell
& "$env:ProgramFiles\TunnelDesk\tunneldesk.com" auto-lock on   # 끄기: off, 상태: 아무것도 붙이지 않음
```

로그인 전 접속(Remote unlock)이 켜져 있어야 한다. 없으면 잠긴 PC에 원격으로 다시 들어갈 수 없으므로 켜지지 않는다.

## macOS 빌드

macOS 13 이상의 Apple Silicon Mac에 Xcode Command Line Tools(Swift 5.10 이상), Node.js, CMake가 필요하다.

```bash
custom/scripts/build-macos.sh
open ~/Applications/TunnelDesk.app
```

`~/Applications/TunnelDesk.app`과 `tunneldesk` 명령이 설치된다. 화면 기록과 손쉬운 사용 권한은 원본과 별도로 허용해야 한다. 개발자 인증서 없이 빌드하면 다시 빌드할 때마다 권한을 새로 허용해야 할 수 있다.

- 다시 설치하기 전에 `tunneldesk stop`으로 실행 중인 앱을 끝낸다.
- `--tests`는 Command Line Tools가 아닌 전체 Xcode가 필요하다. 원본 테스트는 로컬 네트워크와 화면을 쓰므로 SSH로 실행하면 실패할 수 있고, 실패하면 빌드하지 않는다.
- `--no-install`은 앱을 만들기만 하고 설치하지 않는다.

## GitHub Actions

| 워크플로 | 실행 시점 | 하는 일 |
|---|---|---|
| `TunnelDesk Build` | `main`, `feat/**`, `sync/**`에 푸시할 때 | Windows와 macOS에서 빌드하고 테스트한다 |
| `TunnelDesk Release` | `tunneldesk-v*` 태그를 푸시할 때 | Windows 설치 파일을 빌드하고 시험한 뒤 릴리스로 게시한다 |
| `Upstream Sync` | 매일 오전 9시 17분(한국 시간), 직접 실행 | 원본의 새 릴리스를 병합해 보고 결과를 이슈로 남긴다 |
| `Reference Watch` | 매주 월요일 오전 9시 37분(한국 시간), 직접 실행 | tailnet-desk의 새 릴리스 설명을 모아 이슈로 남긴다. 코드는 가져오지 않는다 |

`Upstream Sync`는 릴리스가 나온 지 3일이 지나면 시험한다. 릴리스 설명에 보안 수정이 있으면 기다리지 않고 이슈 제목에 `(보안)`을 붙인다. 한 버전은 한 번만 보고하며, 다시 시험하려면 태그를 입력해 직접 실행한다. 저장소에는 쓰지 않으므로 `main` 반영은 아래 병합 절차로 사람이 한다.

`Reference Watch`는 `custom/references/ideas.md`에 적힌 버전 이후만 알리고, 알린 릴리스는 다시 알리지 않는다. 이미 알린 릴리스에 뒤늦게 추가된 내용은 놓칠 수 있다.

처음 켤 때는 다음 순서를 지킨다. 원본의 워크플로를 먼저 꺼야 원본 이름으로 된 빌드가 실행되지 않는다.

1. Settings → Actions → General에서 Actions를 허용하고, Workflow permissions는 읽기 전용으로 둔다.
2. Actions 화면에서 원본의 `Build Windows (Unsigned)`, `CI Checks`, `Release`, `Auto-close External Pull Requests`를 각각 `Disable workflow`로 끈다.
3. `Upstream Sync`를 태그 `v2.4.0`으로 직접 실행한다. 이미 병합한 버전이라 바뀌는 것 없이 병합, 빌드, 이슈까지 전체 과정을 확인할 수 있다.

원본에 새 워크플로가 생기면 병합한 뒤 바로 켜진다. 이슈에 새로 생기거나 바뀐 목록이 나오면 푸시하기 전에 확인한다. 공개 저장소에 60일 동안 활동이 없으면 GitHub가 예약 실행을 멈춘다.

## 검사 범위

검사는 파일 단위다. 이미 기록된 파일에 다른 수정을 더하면 잡지 못하므로 수정마다 표시를 직접 남긴다.

원본 병합 커밋은 예외다. `upstream-main`을 옮기기 전에는 원본의 변경이 모두 내 수정으로 잡히므로, 아래 순서대로 커밋한 뒤 검사한다.

## 새로 클론했을 때

```bash
git config user.name "COCORO"
git config user.email "44148882+ghshin@users.noreply.github.com"
git config rerere.enabled true
git config core.autocrlf false
git remote add upstream https://github.com/LewisOrton/tailremote.git
git remote set-url --push upstream DISABLED
git branch upstream-main origin/upstream-main
printf '.omc/\n.planning/\n.claude/\n' >> .git/info/exclude
```

## 원본 병합 절차

```bash
git switch main
git switch -c sync/vX.Y.Z
custom/scripts/try-upstream-merge.sh vX.Y.Z <이슈의 커밋>   # 충돌하면 파일 목록을 보여주고 병합을 취소한다
# 충돌하면 git merge --no-ff vX.Y.Z로 다시 병합한다
# 충돌 해결 후 병합 커밋을 만든다
git branch -f upstream-main vX.Y.Z
git diff --check upstream-main   # 남은 충돌 표식 확인
node custom/scripts/check-touchpoints.mjs
```

1. [upstream/TEMPLATE.md](upstream/TEMPLATE.md)를 복사해 `upstream/vX.Y.Z.md`를 쓰고 sync 브랜치에 커밋한다.
2. Windows와 macOS에서 빌드하고 WireGuard 접속, 화면, 키 입력을 확인한다.
3. `upstream-main`과 `sync/vX.Y.Z`를 `origin`에 함께 올려 GitHub에서도 빌드한다. `upstream-main`이 빠지면 원본 수정 검사가 이전 원본과 비교해 실패한다.
4. 확인 후 `main`에서 `git merge --no-ff sync/vX.Y.Z`를 실행한다. 원본 이력이 끊기므로 squash와 rebase는 쓰지 않는다.

원본 태그는 `origin`에 푸시하지 않는다. 내 릴리스 태그와 섞이지 않게 하기 위해서다.

## 버전

내 이름과 버전은 [version.json](version.json)에 둔다. 원본 버전은 원본 파일에서 읽으므로 여기에 적지 않는다. 릴리스 태그는 `tunneldesk-v0.1.0` 형식이다.

## 릴리스

1. `version.json`의 버전을 올리고 `releases/tunneldesk-v<버전>.md`에 설명을 쓴다. 파일 해시는 자동으로 붙는다.
2. `main`에 합쳐 푸시하고 `TunnelDesk Build`가 Windows와 macOS에서 통과하는지 확인한다. 릴리스는 Windows만 다시 빌드한다.
3. 태그를 푸시하면 바로 공개된다.

   ```bash
   git tag tunneldesk-v<버전>
   git push origin tunneldesk-v<버전>
   ```

설명 파일이 없거나 태그와 버전이 다르거나 테스트가 실패하면 게시하지 않는다.

- 일시적인 오류면 Actions에서 다시 실행한다.
- 커밋을 고쳐야 하면 원격과 로컬의 태그를 모두 지우고 새 커밋에 다시 붙여 푸시한다. 옛 실행을 다시 돌리면 옛 커밋이 게시될 수 있으므로 돌리지 않는다.
- 이미 게시했으면 태그를 옮기지 않고 버전을 올린다.
