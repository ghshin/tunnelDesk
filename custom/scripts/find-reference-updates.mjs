// 참고 저장소(tailnet-desk)의 새 릴리스를 묶어 이슈 내용을 만든다. GitHub Actions(custom-reference-watch.yml)에서 실행한다.
// 코드는 가져오지 않는다. 검토한 버전은 custom/references/ideas.md의 표에서 읽는다.
// 환경 변수: GITHUB_REPOSITORY, GH_TOKEN, REPORT_FILE, GITHUB_OUTPUT
import { appendFileSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { SECURITY_PATTERN, TAG_PATTERN, compareTags, getJson } from './find-upstream-release.mjs';

const REFERENCE_REPOSITORY = 'shrimpdev-win/tailnet-desk';
const IDEAS_PATH = 'custom/references/ideas.md';
const TITLE_PATTERN = /^tailnet-desk (v\d+\.\d+\.\d+) 검토/;
// GitHub 이슈 본문은 65,536자까지다. 나머지는 안내 문구와 링크 몫이다.
const NOTES_LIMIT = 50_000;
const KOREAN_SECURITY_PATTERN = /취약점|보안 (?:수정|업데이트|패치)/;

const mentionsSecurity = (text) => SECURITY_PATTERN.test(text) || KOREAN_SECURITY_PATTERN.test(text);

export function readReviewedTag(ideas) {
  const row = ideas.split('\n').find((line) => line.startsWith(`| [${REFERENCE_REPOSITORY}]`));
  const tag = row?.match(/\((v\d+\.\d+\.\d+)\)/)?.[1];
  if (!tag) throw new Error(`${IDEAS_PATH}의 표에서 ${REFERENCE_REPOSITORY}의 확인한 버전을 찾지 못했습니다.`);
  return tag;
}

// 남이 쓴 글이므로 코드 블록에 넣는다. 그러지 않으면 @이름이 알림을 보내고 #번호가 이 저장소의 이슈로 연결된다.
function quote(source) {
  // 백틱이 아주 길면 블록 표시도 길어져 이슈 길이 제한을 넘는다.
  const text = source.replace(/`{10,}/g, '`````');
  const longestRun = Math.max(2, ...[...text.matchAll(/`+/g)].map((match) => match[0].length));
  const fence = '`'.repeat(longestRun + 1);
  return `${fence}text\n${text}\n${fence}`;
}

function describeRelease(release, limit) {
  const notes = (release.body ?? '').replace(/\r\n/g, '\n').trim() || '(설명 없음)';
  const shown = notes.length > limit ? `${notes.slice(0, limit)}\n(뒤는 생략)` : notes;
  const url = `https://github.com/${REFERENCE_REPOSITORY}/releases/tag/${release.tag_name}`;
  return `### [${release.tag_name}](${url}) (${release.published_at.slice(0, 10)})\n\n${quote(shown)}`;
}

export function buildReport({ releases, reviewedTag, reportedTitles }) {
  const reportedTags = reportedTitles.flatMap((title) => title.match(TITLE_PATTERN)?.[1] ?? []);
  const lastSeenTag = [reviewedTag, ...reportedTags].sort(compareTags).at(-1);
  const fresh = releases
    .filter((item) => !item.draft && !item.prerelease && TAG_PATTERN.test(item.tag_name))
    .filter((item) => compareTags(item.tag_name, lastSeenTag) > 0)
    .sort((left, right) => compareTags(left.tag_name, right.tag_name));
  if (!fresh.length) return null;

  const latestTag = fresh.at(-1).tag_name;
  const isSecurity = fresh.some((item) => mentionsSecurity(item.body ?? ''));
  const notesLimit = Math.floor(NOTES_LIMIT / fresh.length);
  const body = [
    `참고 저장소 ${REFERENCE_REPOSITORY}에 새 릴리스 ${fresh.length}개가 나왔다. 코드는 병합하지 않는다.`,
    `- 전체 변경: https://github.com/${REFERENCE_REPOSITORY}/compare/${lastSeenTag}...${latestTag}\n`
      + `- 마지막으로 검토한 버전: ${reviewedTag}`,
    '### 다음에 할 일\n\n'
      + `\`${IDEAS_PATH}\`의 고르는 기준으로 채택, 보류, 제외를 정해 적는다. 표의 확인한 버전(${latestTag})과 커밋도 바꾼 뒤 이 이슈를 닫는다.`,
    ...fresh.map((item) => describeRelease(item, notesLimit)),
  ].join('\n\n');
  return { title: `tailnet-desk ${latestTag} 검토${isSecurity ? ' (보안)' : ''}`, body: `${body}\n` };
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const [releases, issues] = await Promise.all([
    getJson(`repos/${REFERENCE_REPOSITORY}/releases?per_page=30`),
    getJson(`repos/${process.env.GITHUB_REPOSITORY}/issues?state=all&creator=github-actions%5Bbot%5D&per_page=100`),
  ]);
  const report = buildReport({
    releases,
    reviewedTag: readReviewedTag(readFileSync(IDEAS_PATH, 'utf8')),
    reportedTitles: issues.map((issue) => issue.title),
  });
  console.log(report ? `알릴 내용: ${report.title}` : '새로 알릴 릴리스가 없습니다.');
  if (report) writeFileSync(process.env.REPORT_FILE, report.body);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `title=${report?.title ?? ''}\n`);
}
