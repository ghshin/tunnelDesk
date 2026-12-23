import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { findMarkers, findProblems, isCustomPath, parseLedger } from './check-touchpoints.mjs';

const SCRIPT = fileURLToPath(new URL('./check-touchpoints.mjs', import.meta.url));

const entry = (overrides = {}) => ({
  id: 'WG-001', status: '적용', files: ['windows/a.cpp'], missingFields: [], ...overrides,
});
const change = (overrides = {}) => ({
  path: 'windows/a.cpp', deleted: false, markers: ['WG-001'], ...overrides,
});

test('내 전용 경로와 원본 경로를 구분한다', () => {
  for (const path of [
    'custom/README.md', 'windows/host/custom/A.cpp', 'web/custom/index.js',
    'macos/Sources/TailRemote/Custom/A.swift', '.github/workflows/custom-check.yml', '.github/README.md',
    'windows/tests/custom/a.cpp', 'macos/Tests/HostHTTPServerTests/Custom/A.swift', 'tests/custom/a.test.mjs',
  ]) assert.equal(isCustomPath(path), true, path);
  for (const path of ['web/app.js', 'web/customize.js', '.github/workflows/release.yml']) {
    assert.equal(isCustomPath(path), false, path);
  }
});

test('코드 표시에서 ID를 중복 없이 찾는다', () => {
  assert.deepEqual(findMarkers('// CUSTOM(WG-001) a\n# CUSTOM(APP-002)\n// CUSTOM(WG-001)'), ['WG-001', 'APP-002']);
  assert.deepEqual(findMarkers('// WG-001'), []);
});

test('기록에서 상태와 파일을 읽고 코드 블록 안의 예시는 무시한다', () => {
  const markdown = [
    '```', '## WG-999 — 예시', '```',
    '## WG-001 — 인식', '- 상태: 적용', '- 파일: `windows/a.cpp`, `macos/b.swift`',
    '- 이유: 이유', '- 확인: 테스트', '- 제거 조건: 조건',
  ].join('\r\n');
  assert.deepEqual(parseLedger(markdown), [entry({ files: ['windows/a.cpp', 'macos/b.swift'] })]);
});

test('비어 있거나 빠진 항목을 알린다', () => {
  const [parsed] = parseLedger('## WG-001 — 인식\n- 상태: 적용\n- 파일: `a.cpp`\n- 이유:\n- 확인: 테스트');
  assert.deepEqual(parsed.missingFields, ['이유', '제거 조건']);
});

test('기록과 코드가 일치하면 문제가 없다', () => {
  assert.deepEqual(findProblems([entry()], [change()]), []);
});

test('계획 상태는 아직 코드가 없어도 된다', () => {
  assert.deepEqual(findProblems([entry({ status: '계획' })], []), []);
});

for (const [name, entries, changes, expected] of [
  ['기록 없는 원본 수정', [], [change({ markers: [] })], /기록되지 않은 원본 수정/],
  ['기록에 없는 표시 ID', [entry()], [change({ markers: ['WG-001', 'WG-009'] })], /WG-009/],
  ['표시가 빠진 수정', [entry()], [change({ markers: [] })], /표시가 없습니다/],
  ['병합 중 사라진 수정', [entry()], [], /원본과 차이가 없습니다/],
  ['계획 상태인데 이미 수정됨', [entry({ status: '계획' })], [change()], /'적용'으로/],
  ['계획 상태인데 표시 없이 수정됨', [entry({ status: '계획' })], [change({ markers: [] })], /기록되지 않은 원본 수정/],
  ['적용 상태인데 파일이 없음', [entry({ files: [] })], [], /파일 경로가 없습니다/],
  ['원본 파일 삭제', [entry()], [change({ deleted: true, markers: [] })], /삭제/],
  ['중복 ID', [entry(), entry()], [change()], /중복/],
  ['잘못된 상태', [entry({ status: '완료' })], [change()], /상태/],
  ['빠진 항목', [entry({ missingFields: ['확인'] })], [change()], /확인/],
]) {
  test(`문제로 처리: ${name}`, () => {
    assert.match(findProblems(entries, changes).join('\n'), expected);
  });
}

function createRepo() {
  const repo = mkdtempSync(join(tmpdir(), 'touchpoints-'));
  const git = (...args) => execFileSync('git', args, { cwd: repo, stdio: 'pipe' });
  const write = (path, text) => {
    mkdirSync(dirname(join(repo, path)), { recursive: true });
    writeFileSync(join(repo, path), text);
  };
  const commit = (message) => {
    git('add', '-A');
    git('commit', '-qm', message);
  };
  const run = (script = SCRIPT) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [script], { cwd: repo, encoding: 'utf8' });
    return { code: status, output: stdout + stderr };
  };
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'test');
  git('config', 'user.email', 'test@example.invalid');
  git('config', 'core.autocrlf', 'false');
  return { repo, git, write, commit, run };
}

const ledgerFor = (path) =>
  `## WG-001 — 테스트\n- 상태: 적용\n- 파일: \`${path}\`\n- 이유: a\n- 확인: b\n- 제거 조건: c\n`;

test('실제 Git 저장소에서 기록되지 않은 수정은 실패하고 기록하면 통과한다', () => {
  const { repo, git, write, commit, run } = createRepo();
  try {
    write('web/한글 파일.js', 'original\n');
    commit('upstream');
    git('branch', 'upstream-main');
    write('custom/core-touchpoints.md', '# 기록\n');
    assert.equal(run().code, 0);

    write('web/한글 파일.js', '// CUSTOM(WG-001)\nchanged\n');
    write('web/new.js', 'untracked\n');
    const failed = run();
    assert.equal(failed.code, 1);
    assert.match(failed.output, /한글 파일\.js/);
    assert.match(failed.output, /new\.js/);

    rmSync(join(repo, 'web/new.js'));
    write('custom/core-touchpoints.md', ledgerFor('web/한글 파일.js'));
    assert.equal(run().code, 0);

    git('branch', '-D', 'upstream-main');
    const noBase = run();
    assert.equal(noBase.code, 2);
    assert.match(noBase.output, /upstream-main/);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test('새 원본 릴리스를 병합하면 upstream-main을 옮긴 뒤 통과한다', () => {
  const { repo, git, write, commit, run } = createRepo();
  try {
    write('web/app.js', 'first\n\n\n\nlast\n');
    commit('v1');
    git('branch', 'upstream-main');
    git('switch', '-qc', 'release');
    write('web/app.js', 'first\n\n\n\nlast v2\n');
    write('web/added.js', 'v2\n');
    commit('v2');
    git('tag', 'v2');

    git('switch', '-q', 'main');
    write('web/app.js', '// CUSTOM(WG-001)\nfirst\n\n\n\nlast\n');
    write('custom/core-touchpoints.md', ledgerFor('web/app.js'));
    commit('mine');
    assert.equal(run().code, 0);

    git('merge', '-q', '--no-ff', '--no-edit', 'v2');
    assert.match(run().output, /added\.js/);
    git('branch', '-f', 'upstream-main', 'v2');
    assert.equal(run().code, 0);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test('링크 경로로 실행해도 검사를 건너뛰지 않는다', () => {
  const { repo, write, commit, git, run } = createRepo();
  const link = `${repo}-link`;
  try {
    write('web/app.js', 'original\n');
    commit('upstream');
    git('branch', 'upstream-main');
    write('custom/core-touchpoints.md', '# 기록\n');
    write('web/app.js', 'changed\n');
    symlinkSync(dirname(SCRIPT), link, 'junction');
    assert.equal(run(join(link, 'check-touchpoints.mjs')).code, 1);
  } finally {
    rmSync(link, { force: true, recursive: true });
    rmSync(repo, { recursive: true, force: true });
  }
});
