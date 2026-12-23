// 원본(TailRemote) 파일의 수정이 모두 custom/core-touchpoints.md에 기록됐는지 검사한다.
// 사용법: node custom/scripts/check-touchpoints.mjs
// 종료 코드: 0 통과, 1 기록과 코드가 다름, 2 검사를 실행할 수 없음
import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const LEDGER_PATH = 'custom/core-touchpoints.md';
const UPSTREAM_BRANCHES = ['upstream-main', 'origin/upstream-main'];
const CUSTOM_PREFIXES = [
  'custom/',
  'windows/host/custom/',
  'macos/Sources/TailRemote/Custom/',
  'web/custom/',
  'windows/tests/custom/',
  'macos/Tests/HostHTTPServerTests/Custom/',
  'tests/custom/',
  '.github/workflows/custom-',
  '.github/README.md',
];
const STATUS_PLANNED = '계획';
const STATUS_APPLIED = '적용';
const REQUIRED_FIELDS = ['상태', '파일', '이유', '확인', '제거 조건'];
const GIT_OUTPUT_LIMIT_BYTES = 64 * 1024 * 1024;

export const isCustomPath = (path) => CUSTOM_PREFIXES.some((prefix) => path.startsWith(prefix));

// shortcut: 주석을 못 넣는 파일(이미지, JSON)은 표시를 남길 수 없다. 그런 원본을 고칠 일이 생기면 예외 항목을 추가한다.
export const findMarkers = (text) =>
  [...new Set([...text.matchAll(/CUSTOM\(([A-Z]+-\d{3})\)/g)].map((match) => match[1]))];

export function parseLedger(markdown) {
  const withoutExamples = markdown.replace(/\r\n/g, '\n').replace(/^```[\s\S]*?^```/gm, '');
  return withoutExamples.split(/^## /m).slice(1).flatMap((section) => {
    const id = section.match(/^[A-Z]+-\d{3}/)?.[0];
    if (!id) return [];
    const fields = Object.fromEntries(
      [...section.matchAll(/^- ([^:\n]+):[ \t]*(.*)$/gm)].map((match) => [match[1].trim(), match[2].trim()]),
    );
    return [{
      id,
      status: fields['상태'] ?? '',
      files: [...(fields['파일'] ?? '').matchAll(/`([^`]+)`/g)].map((match) => match[1]),
      missingFields: REQUIRED_FIELDS.filter((name) => !fields[name]),
    }];
  });
}

function findEntryProblems(entry, changes) {
  const problems = entry.missingFields.map((name) => `${entry.id}: '${name}' 항목이 비어 있습니다.`);
  if (![STATUS_PLANNED, STATUS_APPLIED].includes(entry.status)) {
    return [...problems, `${entry.id}: 상태는 '${STATUS_PLANNED}' 또는 '${STATUS_APPLIED}'이어야 합니다.`];
  }
  if (entry.status === STATUS_PLANNED) {
    return changes.some((change) => change.markers.includes(entry.id))
      ? [...problems, `${entry.id}: 코드에 이미 있습니다. 상태를 '${STATUS_APPLIED}'으로 바꾸세요.`]
      : problems;
  }
  if (!entry.files.length) return [...problems, `${entry.id}: 백틱으로 감싼 파일 경로가 없습니다.`];
  return [...problems, ...entry.files.flatMap((path) => {
    const change = changes.find((candidate) => candidate.path === path);
    if (!change) return [`${entry.id}: ${path}에 원본과 차이가 없습니다. 병합 중 수정이 사라졌는지 확인하세요.`];
    if (change.deleted || change.markers.includes(entry.id)) return [];
    return [`${entry.id}: ${path}에 CUSTOM(${entry.id}) 표시가 없습니다.`];
  })];
}

function findChangeProblems(change, entries) {
  if (change.deleted) return [`${change.path}: 원본 파일을 삭제하지 마세요. 병합할 때마다 충돌합니다.`];
  const listedIn = (id) => entries.some((entry) => entry.id === id && entry.files.includes(change.path));
  const unlisted = change.markers.filter((id) => !listedIn(id))
    .map((id) => `${change.path}: CUSTOM(${id})이 ${LEDGER_PATH}의 해당 항목에 없습니다.`);
  const recorded = entries.some((entry) => entry.status === STATUS_APPLIED && entry.files.includes(change.path));
  return change.markers.length || recorded ? unlisted : [`${change.path}: 기록되지 않은 원본 수정입니다.`];
}

export function findProblems(entries, changes) {
  const ids = entries.map((entry) => entry.id);
  const duplicates = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
  return [
    ...duplicates.map((id) => `${id}: ID가 중복됩니다.`),
    ...entries.flatMap((entry) => findEntryProblems(entry, changes)),
    ...changes.flatMap((change) => findChangeProblems(change, entries)),
  ];
}

const git = (cwd, ...args) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe', maxBuffer: GIT_OUTPUT_LIMIT_BYTES });

function findUpstreamBase(root) {
  for (const branch of UPSTREAM_BRANCHES) {
    try {
      return git(root, 'merge-base', 'HEAD', branch).trim();
    } catch { /* 이 이름의 브랜치가 없으면 다음 후보를 본다. */ }
  }
  throw new Error(`비교할 원본 브랜치가 없습니다: ${UPSTREAM_BRANCHES.join(', ')}`);
}

function readMarkers(root, path) {
  try {
    return findMarkers(readFileSync(join(root, path), 'utf8'));
  } catch (error) {
    throw new Error(`${path}을(를) 읽을 수 없습니다: ${error.message}`);
  }
}

function readChanges(root, base) {
  // 이름 변경도 원본 삭제로 드러나도록 rename 감지를 끈다.
  const tracked = git(root, 'diff', '--name-status', '--no-renames', '-z', base).split('\0').slice(0, -1);
  const changed = tracked.flatMap((status, index) =>
    index % 2 === 0 ? [{ path: tracked[index + 1], deleted: status === 'D' }] : []);
  const untracked = git(root, 'ls-files', '--others', '--exclude-standard', '-z').split('\0').slice(0, -1)
    .map((path) => ({ path, deleted: false }));
  return [...changed, ...untracked].filter(({ path }) => !isCustomPath(path)).map((change) => ({
    ...change,
    markers: change.deleted ? [] : readMarkers(root, change.path),
  }));
}

function main() {
  try {
    const root = git(process.cwd(), 'rev-parse', '--show-toplevel').trim();
    const entries = parseLedger(readFileSync(join(root, LEDGER_PATH), 'utf8'));
    const base = findUpstreamBase(root);
    const changes = readChanges(root, base);
    const problems = findProblems(entries, changes);
    console.log(`비교한 원본: ${git(root, 'log', '-1', '--format=%h %s', base).trim()}`);
    if (problems.length) {
      console.error(`원본 수정 검사 실패 (${problems.length}건)\n${problems.map((line) => `- ${line}`).join('\n')}`);
      return 1;
    }
    console.log(`원본 수정 검사 통과: 수정한 원본 파일 ${changes.length}개, 기록 ${entries.length}건`);
    return 0;
  } catch (error) {
    console.error(`원본 수정 검사를 실행할 수 없습니다: ${error.message}`);
    return 2;
  }
}

// import.meta.url은 실제 경로이므로, 링크 경로로 실행해도 검사가 돌도록 실제 경로끼리 비교한다.
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) process.exitCode = main();
