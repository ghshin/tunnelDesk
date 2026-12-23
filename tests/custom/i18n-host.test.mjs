import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { I18N_VERSION, setLocale, t } from '../../web/i18n.js';

test('번역 파일을 원작자 서버가 아니라 접속한 호스트에서 받는다', async (context) => {
  const pack = JSON.parse(readFileSync(new URL('../../web/i18n/ko.json', import.meta.url), 'utf8'));
  const requested = [];
  context.mock.method(globalThis, 'fetch', async (url) => {
    requested.push(url);
    return { ok: true, json: async () => pack };
  });

  assert.equal(await setLocale('ko'), true);
  assert.deepEqual(requested, [`/i18n/ko.json?v=${I18N_VERSION}`]);
  assert.equal(t('conn.connect'), pack['conn.connect']);
});
