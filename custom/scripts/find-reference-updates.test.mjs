import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildReport, readReviewedTag } from './find-reference-updates.mjs';

const release = (tag, body = '', extra = {}) => ({
  tag_name: tag, body, published_at: '2027-01-02T03:04:05Z', html_url: `https://example.test/${tag}`, ...extra,
});
const report = (releases, reportedTitles = []) => buildReport({ releases, reviewedTag: 'v1.4.3', reportedTitles });

test('검토한 버전보다 새 릴리스를 오래된 순서로 묶는다', () => {
  const { title, body } = report([release('v1.10.0', '열'), release('v1.4.3', '이미 검토'), release('v1.5.0', '다섯')]);
  assert.equal(title, 'tailnet-desk v1.10.0 검토');
  assert.ok(body.indexOf('다섯') < body.indexOf('열'));
  assert.ok(!body.includes('이미 검토'));
  assert.ok(body.includes('/compare/v1.4.3...v1.10.0'));
});

test('새 릴리스가 없으면 알리지 않는다', () => {
  assert.equal(report([release('v1.4.3'), release('v1.4.2')]), null);
});

test('이미 알린 버전은 다시 넣지 않고 그 뒤의 것만 알린다', () => {
  const releases = [release('v1.6.0', '여섯'), release('v1.5.0', '다섯')];
  assert.equal(report(releases, ['tailnet-desk v1.6.0 검토']), null);
  assert.equal(report(releases, ['tailnet-desk v1.6.0 검토 (보안)']), null);
  const { body } = report(releases, ['tailnet-desk v1.5.0 검토', '원본 v9.0.0 병합 검토']);
  assert.ok(body.includes('여섯') && !body.includes('다섯'));
});

test('보안 수정이 있으면 제목에 표시한다', () => {
  assert.equal(report([release('v1.6.0'), release('v1.5.0', 'Fixes CVE-2027-1')]).title, 'tailnet-desk v1.6.0 검토 (보안)');
});

test('초안, 시험판, 형식이 다른 태그는 무시한다', () => {
  assert.equal(report([
    release('v1.5.0', '', { draft: true }), release('v1.6.0', '', { prerelease: true }), release('v1.7.0;rm -rf'),
  ]), null);
});

test('릴리스 설명이 코드 블록을 빠져나와 멘션이나 링크가 되지 않는다', () => {
  const { body } = report([release('v1.5.0', '```\n@someone\n````\n끝')]);
  assert.ok(body.includes('`````text\n```\n@someone\n````\n끝\n`````'));
});

test('설명이 길거나 없어도 GitHub 이슈 길이 제한을 넘지 않는다', () => {
  const releases = Array.from({ length: 30 }, (_, index) => release(`v2.${index}.0`, '가'.repeat(50_000)));
  assert.ok(report([...releases, release('v3.0.0', null)]).body.length < 65_536);
});

test('백틱이 비정상적으로 길어도 이슈 길이 제한을 넘지 않는다', () => {
  assert.ok(report([release('v1.5.0', '`'.repeat(50_000))]).body.length < 65_536);
});

test('한국어로만 쓴 보안 수정도 표시하고 기능 설명과 구분한다', () => {
  assert.match(report([release('v1.5.0', '원격 코드 실행 취약점을 고쳤습니다')]).title, /\(보안\)$/);
  assert.doesNotMatch(report([release('v1.5.0', 'UAC 보안 화면 제어를 추가했습니다')]).title, /\(보안\)$/);
});

test('검토한 버전을 ideas.md에서 읽는다', () => {
  assert.match(readReviewedTag(readFileSync('custom/references/ideas.md', 'utf8')), /^v\d+\.\d+\.\d+$/);
  assert.throws(() => readReviewedTag('| [kstost/cokactail](x) | `abc` (v1.3.6) | 2026-12-23 |'));
});
