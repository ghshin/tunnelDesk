#!/bin/bash
# GitHub Actions의 임시 복사본에 UPSTREAM_TAG를 병합한다. 결과는 푸시하지 않는다.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true ]] || { echo 'GitHub Actions에서만 실행합니다.' >&2; exit 2; }
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git switch --quiet --create "ci-sync/$UPSTREAM_TAG"
"$(dirname "$0")/try-upstream-merge.sh" "$UPSTREAM_TAG" "${UPSTREAM_COMMIT:-}"
# check-touchpoints가 새 원본과 비교하게 한다.
git branch --force upstream-main "$UPSTREAM_TAG"
