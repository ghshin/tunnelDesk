#!/bin/bash
# 지금 브랜치에 원본 태그를 병합해 본다. 버려도 되는 복사본이나 sync/* 브랜치에서만 실행한다.
# 사용법: custom/scripts/try-upstream-merge.sh v2.5.0 [커밋]
# 커밋을 주면 태그가 그 커밋을 가리킬 때만 병합한다. 태그는 나중에 다른 커밋으로 바뀔 수 있다.
# 종료 코드: 0 성공, 1 충돌(충돌한 파일을 출력하고 병합을 취소), 2 실행할 수 없음
set -euo pipefail

tag="${1:-}"
expected_commit="${2:-}"
[[ "$tag" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo '사용법: try-upstream-merge.sh v2.5.0 [커밋]' >&2; exit 2; }
branch=$(git branch --show-current)
[[ "$branch" != main && "$branch" != upstream-main ]] || { echo "${branch}에서는 실행하지 않습니다." >&2; exit 2; }
[[ -z "$(git status --porcelain --untracked-files=no)" ]] || { echo '커밋하지 않은 수정이 있습니다.' >&2; exit 2; }

git fetch --quiet --no-tags https://github.com/LewisOrton/tailremote.git "refs/tags/${tag}:refs/tags/${tag}" || exit 2
commit=$(git rev-parse "${tag}^{commit}")
if [[ -n "$expected_commit" && "$commit" != "$expected_commit" ]]; then
  echo "${tag}가 시험한 커밋과 다릅니다. 예상 ${expected_commit}, 실제 ${commit}" >&2
  exit 2
fi

if ! git merge --no-ff --no-edit --quiet "$tag" >&2; then
  conflicts=$(git diff --name-only --diff-filter=U)
  [[ -n "$conflicts" ]] || { echo '충돌이 아닌 이유로 병합하지 못했습니다.' >&2; exit 2; }
  git merge --abort
  echo "$conflicts"
  exit 1
fi
