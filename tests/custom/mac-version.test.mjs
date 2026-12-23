import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

test('Mac 앱의 버전이 custom/version.json과 같다', () => {
  const [, version] = read('macos/Sources/TailRemote/Custom/CustomRules.swift').match(/static let version = "([^"]+)"/);
  assert.equal(version, JSON.parse(read('custom/version.json')).version);
});
