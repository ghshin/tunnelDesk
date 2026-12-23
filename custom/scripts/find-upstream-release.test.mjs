import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseRelease, issueTitle, readBaseVersion } from './find-upstream-release.mjs';

const NOW = Date.parse('2026-12-31T00:00:00Z');
const release = (tag, publishedAt, extra = {}) => ({ tag_name: tag, published_at: publishedAt, body: '', ...extra });
const chooseWithTitle = (releases, extra = {}) =>
  chooseRelease({ releases, baseVersion: '2.4.0', reportedTitles: [], now: NOW, ...extra });
const choose = (...args) => chooseWithTitle(...args)?.tag ?? null;

test('3일이 지난 새 릴리스를 고른다', () => {
  assert.equal(choose([release('v2.5.0', '2026-12-28T00:00:00Z')]), 'v2.5.0');
  assert.equal(choose([release('v2.5.0', '2026-12-28T00:00:01Z')]), null);
});

test('이미 병합한 버전과 이전 버전은 고르지 않는다', () => {
  assert.equal(choose([release('v2.4.0', '2026-12-01T00:00:00Z'), release('v2.3.9', '2026-12-01T00:00:00Z')]), null);
});

test('숫자로 비교해 가장 새 버전을 고른다', () => {
  assert.equal(choose([release('v2.9.0', '2026-12-01T00:00:00Z'), release('v2.10.0', '2026-12-02T00:00:00Z')]), 'v2.10.0');
});

test('최신이 아직 3일이 안 됐으면 기다린 것 중에서 고른다', () => {
  assert.equal(choose([release('v2.6.0', '2026-12-30T00:00:00Z'), release('v2.5.0', '2026-12-20T00:00:00Z')]), 'v2.5.0');
});

test('보안 수정이 있으면 기다리지 않고 최신 버전을 고른다', () => {
  const security = release('v2.5.0', '2026-12-30T00:00:00Z', { body: 'Fixes CVE-2026-1234' });
  assert.equal(choose([security]), 'v2.5.0');
  assert.equal(choose([release('v2.5.1', '2026-12-30T12:00:00Z'), security]), 'v2.5.1');
});

test('원본이 실제로 쓰는 보안 표현을 알아보고 기능 설명과 구분한다', () => {
  const body = (text) => [release('v2.5.0', '2026-12-30T00:00:00Z', { body: text })];
  assert.equal(choose(body('- **Security hardening across hosts and transport**: ...')), 'v2.5.0');
  assert.equal(choose(body('Works on the secure desktop')), null);
});

test('보안 릴리스는 제목으로 구분하고, 뒤늦게 추가된 보안 내용도 한 번만 다시 알린다', () => {
  const releases = [release('v2.5.0', '2026-12-01T00:00:00Z', { body: 'CVE-2026-1' })];
  const reportedTitles = [issueTitle('v2.5.0')];
  assert.equal(chooseWithTitle(releases, { reportedTitles }).title, '원본 v2.5.0 병합 검토 (보안)');
  assert.equal(choose(releases, { reportedTitles: [...reportedTitles, issueTitle('v2.5.0', true)] }), null);
});

test('이미 알린 보안 릴리스 뒤에 나온 일반 릴리스는 3일을 기다린다', () => {
  const releases = [
    release('v2.6.0', '2026-12-30T00:00:00Z'),
    release('v2.5.0', '2026-12-01T00:00:00Z', { body: 'CVE-2026-1' }),
  ];
  assert.equal(choose(releases, { reportedTitles: [issueTitle('v2.5.0', true)] }), null);
});

test('초안, 시험판, 형식이 다른 태그는 무시한다', () => {
  assert.equal(choose([
    release('v2.5.0', '2026-12-01T00:00:00Z', { draft: true }),
    release('v2.6.0', '2026-12-01T00:00:00Z', { prerelease: true }),
    release('v2.7.0;rm -rf', '2026-12-01T00:00:00Z'),
  ]), null);
});

test('이미 보고한 버전은 다시 고르지 않는다', () => {
  const releases = [release('v2.5.0', '2026-12-01T00:00:00Z')];
  assert.equal(choose(releases, { reportedTitles: [issueTitle('v2.5.0')] }), null);
});

test('변경 기록의 첫 버전을 기반 버전으로 읽는다', () => {
  assert.equal(readBaseVersion('# Changelog\r\n\r\n## v2.4.0 (2026-12-21)\r\n\r\n## v2.3.2'), '2.4.0');
  assert.throws(() => readBaseVersion('# Changelog'));
});
