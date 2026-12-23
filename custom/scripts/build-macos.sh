#!/bin/bash
# TunnelDesk.app을 만들어 ~/Applications에 설치한다. 원본 TailRemote.app은 건드리지 않는다.
# 사용법: custom/scripts/build-macos.sh [--tests] [--no-install]
set -euo pipefail

run_tests=0
install=1
for argument in "$@"; do
  case "$argument" in
    --tests) run_tests=1 ;;
    --no-install) install=0 ;;
    *) echo "알 수 없는 옵션: $argument" >&2; exit 2 ;;
  esac
done

for tool in node git python3 swift; do
  command -v "$tool" >/dev/null || { echo "$tool이(가) 필요합니다." >&2; exit 2; }
done

repository=$(cd "$(dirname "$0")/../.." && pwd)
source_copy="$repository/dist/tunneldesk/source"

# 원본 버전은 원본의 변경 기록에서 읽는다. 지정하지 않으면 2.0.0으로 표시된다.
upstream_version=$(sed -nE 's/^## v([0-9]+\.[0-9]+\.[0-9]+).*/\1/p' "$repository/CHANGELOG.md" | sed -n 1p)
[[ -n "$upstream_version" ]] || { echo 'CHANGELOG.md에서 원본 버전을 찾지 못했습니다.' >&2; exit 1; }

node "$repository/custom/scripts/stage-tunneldesk.mjs" "$source_copy"
for key in CFBundleShortVersionString CFBundleVersion; do
  /usr/libexec/PlistBuddy -c "Set :$key $upstream_version" "$source_copy/macos/Packaging/Info.plist"
done
"$source_copy/tailrtc/scripts/build_mbedtls_min.sh"

if [[ "$run_tests" == 1 ]]; then
  TAILREMOTE_SKIP_WEBRTC=1 swift test --package-path "$source_copy/macos" \
    --disable-automatic-resolution --filter HostHTTPServerTests
fi

"$source_copy/macos/build.sh"
node "$repository/custom/scripts/stage-tunneldesk.mjs" --verify \
  "$source_copy/macos/.build/TunnelDesk.app/Contents/MacOS/TunnelDesk"

if [[ "$install" == 1 ]]; then
  "$source_copy/macos/install.sh"
  echo "실행: open ~/Applications/TunnelDesk.app"
fi
