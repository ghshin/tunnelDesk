import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { ICONS, findLeftovers, findStageProblems, i18nVersion, isolate, isolatePath } from './stage-tunneldesk.mjs';

const HOST = 'windows/host/Main.cpp';

test('앱 이름과 명령 이름을 바꾼다', () => {
  assert.equal(isolate('L"TailRemote.exe", L"tailremote.com"', HOST), 'L"TunnelDesk.exe", L"tunneldesk.com"');
  assert.equal(isolate('L"Global\\\\TailRemote.Host"', HOST), 'L"Global\\\\TunnelDesk.Host"');
  assert.equal(isolate('L"TAILREMOTE_PANEL_PORT"', HOST), 'L"TUNNELDESK_PANEL_PORT"');
  assert.equal(isolate('"tr_sess=" + cookie', HOST), '"td_sess=" + cookie');
  assert.equal(isolate('L"._tailremote._tcp.local"', HOST), 'L"._tunneldesk._tcp.local"');
});

test('따로 나뉜 번역 파일도 바꾼다', () => {
  assert.equal(isolate('"TailRemote 17581"', 'windows/host/I18nLocales.inc'), '"TunnelDesk 17591"');
});

test('원작자 주소, 저작권, 기기 사이의 통신 규약은 그대로 둔다', () => {
  for (const text of [
    'https://tailremote.com/SKILL.md',
    'https://github.com/LewisOrton/tailremote/releases',
    '"dl.tailremote.com"',
    '"TailRemote Contributors (AGPL-3.0)"',
    'set("service", "tailremote")',
    'str("service") == "tailremote"',
    "json.loads(body)['service'],'tailremote'",
    "'service': 'tailremote',",
  ]) assert.equal(isolate(text, HOST), text);
});

test('내부 포트는 주소 안에서도 바꾸고 Tailscale 포트는 그대로 둔다', () => {
  assert.equal(isolate('serve --https=7443 http://127.0.0.1:17581', HOST), 'serve --https=7443 http://127.0.0.1:17591');
  assert.equal(isolate('test ? 17582 : 17581', HOST), 'test ? 17592 : 17591');
  assert.equal(isolate('217581 175810', HOST), '217581 175810');
});

test('접속 포트는 앱 코드에서만 바꾼다', () => {
  assert.equal(isolate('kDefaultPort = 7444;', HOST), 'kDefaultPort = 7445;');
  assert.equal(isolate('http://192.168.1.42:7444/', 'windows/tests/test_miniqr.cpp'), 'http://192.168.1.42:7444/');
});

test('내 코드와 범위 밖 파일은 바꾸지 않는다', () => {
  for (const path of ['windows/host/custom/TunnelDesk.h', 'windows/tests/custom/a.cpp', 'macos/Sources/TailRemote/Custom/A.swift', 'tailrtc/src/a.c', 'windows/Packaging/a.ico']) {
    assert.equal(isolate('TailRemote 17581', path), 'TailRemote 17581');
  }
});

test('설정을 함께 쓰게 만드는 환경 변수 이름을 바꾼다', () => {
  const path = 'macos/Sources/TailRemote/DirectNetwork.swift';
  assert.equal(isolate('["TAILREMOTE_SETTINGS_PATH"]', path), '["TUNNELDESK_SETTINGS_PATH"]');
  assert.equal(isolate('["TAILREMOTE_ALLOW_SW_ENCODER"]', path), '["TUNNELDESK_ALLOW_SW_ENCODER"]');
  assert.equal(isolate('["TAILREMOTE_TAILVISION"]', path), '["TUNNELDESK_TAILVISION"]');
  assert.equal(isolate('#if TAILREMOTE_RELEASE_APP', path), '#if TAILREMOTE_RELEASE_APP');
});

test('macOS 앱은 원작자의 도메인을 쓰지 않고 서비스 이름은 유지한다', () => {
  const path = 'macos/Sources/TailRemote/CLI.swift';
  assert.equal(isolate('"com.reddawn.tailremote.daemon"', path), '"io.github.ghshin.tunneldesk.daemon"');
  assert.equal(isolate('localPort: UInt16 = 17581; defaultPort = 7444', path), 'localPort: UInt16 = 17591; defaultPort = 7445');
  for (const text of ['"service": "tailremote",', '{"service":"tailremote","viewing":false}', 'dict["service"] as? String == "tailremote"']) {
    assert.equal(isolate(text, path), text);
  }
  assert.equal(isolate('port: 7444', 'macos/Tests/A.swift'), 'port: 7444');
  assert.equal(isolate('XCTAssertEqual(preferred, 7444)', 'macos/Tests/A.swift'), 'XCTAssertEqual(preferred, 7445)');
});

test('파일 이름도 바꾼다', () => {
  assert.equal(isolatePath('macos/Packaging/com.reddawn.tailremote.daemon.plist'), 'macos/Packaging/io.github.ghshin.tunneldesk.daemon.plist');
  assert.equal(isolatePath('macos/Sources/TailRemote/Custom/CustomRules.swift'), 'macos/Sources/TunnelDesk/Custom/CustomRules.swift');
  assert.equal(isolatePath('windows/Packaging/TailRemote.ico'), 'windows/Packaging/TunnelDesk.ico');
});

test('빌드 결과에 남은 이름을 두 가지 문자 형식에서 찾는다', () => {
  const allowed = Buffer.from('TunnelDesk 0.1.0 (TailRemote 2.4.0)\0https://tailremote.com/SKILL.md\0');
  assert.deepEqual(findLeftovers(allowed), []);
  assert.equal(findLeftovers(Buffer.from('Software\\TailRemote\0', 'utf16le')).length, 1);
  assert.equal(findLeftovers(Buffer.from('x\0http://127.0.0.1:17581\0')).length, 1);
});

test('주소 바로 뒤에 붙은 문장의 이름은 바꾼다', () => {
  assert.equal(isolate('https://tailremote.com/SKILL.md，TailRemote', 'web/a.js'), 'https://tailremote.com/SKILL.md，TunnelDesk');
});

test('원본의 코드 모양이 바뀌어 규칙이 빗나가면 알린다', () => {
  const normal = [
    ['windows/host/HostRoutes.cpp', 'set("service", "tailremote")'],
    ['windows/host/Peer.cpp', '"tailremote"'],
    ['macos/Sources/TunnelDesk/HostControllerRoutes.swift', '"service": "tailremote"'],
    ['macos/Sources/VirtualDisplay/TVVirtualMonitor.m', isolate('serialNum = 1;', 'macos/Sources/VirtualDisplay/TVVirtualMonitor.m')],
    ['macos/Sources/TunnelDesk/PeerDiscovery.swift', '"tailremote" "tailremote"'],
  ];
  assert.deepEqual(findStageProblems(new Map(normal)), []);
  assert.equal(findStageProblems(new Map(normal.slice(0, 4))).length, 1);
  assert.equal(findStageProblems(new Map([...normal, ['shared/a.h', 'port = 17583']])).length, 1);
  assert.equal(findStageProblems(new Map([...normal, ['shared/a.h', 'port = 7444']])).length, 1);
  assert.deepEqual(findStageProblems(new Map([...normal, ['windows/tests/a.cpp', ':7444/']])), []);
});

test('바꿔 넣을 아이콘이 모두 있다', () => {
  for (const icon of Object.values(ICONS)) assert.ok(existsSync(new URL(`../../${icon}`, import.meta.url)), icon);
});

test('번역 버전은 언어 순서와 키 순서를 고정해 계산한다', () => {
  const packs = (order) => () => Object.fromEntries(order.map((key) => [key, key]));
  assert.equal(i18nVersion(packs(['a', 'b'])), i18nVersion(packs(['b', 'a'])));
  assert.match(i18nVersion(packs(['a'])), /^[0-9a-f]{12}$/);
});
