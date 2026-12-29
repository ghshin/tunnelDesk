// 병합을 시험할 원본 릴리스를 찾는다. GitHub Actions(custom-upstream-sync.yml)에서 실행한다.
// 환경 변수: GITHUB_REPOSITORY, GH_TOKEN, REQUESTED_TAG(직접 실행할 때만), GITHUB_OUTPUT
import { appendFileSync, readFileSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const UPSTREAM_REPOSITORY = 'LewisOrton/tailremote';
const WAIT_MS = 3 * 24 * 60 * 60 * 1000;
export const TAG_PATTERN = /^v(\d+)\.(\d+)\.(\d+)$/;
export const SECURITY_PATTERN = /CVE-\d|GHSA-|vulnerab|security (?:hardening|fix|patch|update|issue)/i;

export const issueTitle = (tag, isSecurity = false) => `원본 ${tag} 병합 검토${isSecurity ? ' (보안)' : ''}`;

export function readBaseVersion(changelog) {
  const version = changelog.match(/^## v(\d+\.\d+\.\d+)/m)?.[1];
  if (!version) throw new Error('CHANGELOG.md에서 원본 버전을 찾지 못했습니다.');
  return version;
}

export function compareTags(left, right) {
  const [a, b] = [left, right].map((tag) => tag.match(TAG_PATTERN).slice(1).map(Number));
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

export function chooseRelease({ releases, baseVersion, reportedTitles, now }) {
  const newer = releases
    .filter((item) => !item.draft && !item.prerelease && TAG_PATTERN.test(item.tag_name))
    .filter((item) => compareTags(item.tag_name, `v${baseVersion}`) > 0)
    .sort((left, right) => compareTags(right.tag_name, left.tag_name));
  const isReported = (tag, isSecurity) => reportedTitles.includes(issueTitle(tag, isSecurity));

  // 제목이 다르므로, 이미 보고한 버전에 뒤늦게 보안 내용이 추가돼도 다시 알린다.
  const isCovered = ({ tag_name: tag }) =>
    newer.some((item) => compareTags(item.tag_name, tag) >= 0 && isReported(item.tag_name, true));
  if (newer.some((item) => SECURITY_PATTERN.test(item.body ?? '') && !isCovered(item))) {
    return { tag: newer[0].tag_name, title: issueTitle(newer[0].tag_name, true) };
  }

  const waited = newer.find((item) => now - Date.parse(item.published_at) >= WAIT_MS)?.tag_name;
  return waited && !isReported(waited) && !isReported(waited, true) ? { tag: waited, title: issueTitle(waited) } : null;
}

export async function getJson(path) {
  const response = await fetch(`https://api.github.com/${path}`, {
    headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: 'application/vnd.github+json' },
  });
  if (!response.ok) throw new Error(`GitHub 요청 실패(${response.status}): ${path}`);
  return response.json();
}

async function findRelease() {
  const requested = process.env.REQUESTED_TAG?.trim();
  if (requested) {
    if (!TAG_PATTERN.test(requested)) throw new Error('태그는 v2.5.0 형식이어야 합니다.');
    return { tag: requested, title: issueTitle(requested) };
  }
  const [releases, issues] = await Promise.all([
    getJson(`repos/${UPSTREAM_REPOSITORY}/releases?per_page=30`),
    getJson(`repos/${process.env.GITHUB_REPOSITORY}/issues?state=all&creator=github-actions%5Bbot%5D&per_page=100`),
  ]);
  return chooseRelease({
    releases,
    baseVersion: readBaseVersion(readFileSync('CHANGELOG.md', 'utf8')),
    reportedTitles: issues.map((issue) => issue.title),
    now: Date.now(),
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const release = await findRelease();
  console.log(release ? `병합을 시험할 버전: ${release.tag}` : '새로 시험할 버전이 없습니다.');
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `tag=${release?.tag ?? ''}\ntitle=${release?.title ?? ''}\n`);
  }
}
