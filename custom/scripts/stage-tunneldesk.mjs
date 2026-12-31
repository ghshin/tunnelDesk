// 원본과 함께 설치하고 실행할 수 있도록, 소스 복사본에서만 이름과 포트를 TunnelDesk용으로 바꾼다.
// 저장소의 원본 파일은 그대로 두므로 원본을 병합할 때 충돌이 늘지 않는다.
// 사용법: node custom/scripts/stage-tunneldesk.mjs <복사할 폴더>
//         node custom/scripts/stage-tunneldesk.mjs --verify <실행 파일>...
// 종료 코드: 0 성공, 1 실행 파일에 원본 이름이 남음, 2 실행할 수 없음
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const STAGED_PATHS = [
  'windows', 'macos', 'web', 'shared', 'tailrtc', 'tailvision', 'scripts', 'tests/windows', 'tests/media', 'tests/custom',
  'custom/version.json', 'LICENSE', 'THIRD_PARTY_LICENSES.md', 'CHANGELOG.md',
];
const RENAMED_ROOTS = ['windows/', 'macos/', 'web/', 'tests/windows/'];
const DIRECT_PORT_ROOTS = ['windows/host/', 'windows/panel/', 'macos/Sources/', 'web/'];
const TEXT_EXTENSIONS = new Set([
  '.c', '.cpp', '.h', '.inc', '.in', '.rc', '.manifest', '.txt', '.ps1', '.py', '.js', '.html', '.css', '.json', '.webmanifest',
  '.swift', '.sh', '.plist', '.m',
]);
// 원본의 그림 파일은 그대로 두고 복사본에서만 내 아이콘으로 바꾼다. custom/scripts/make-icons.py로 만든다.
export const ICONS = {
  'windows/Packaging/TunnelDesk.ico': 'custom/assets/icon.ico',
  'macos/Packaging/TunnelDesk.icns': 'custom/assets/icon.icns',
  'web/icon.svg': 'custom/assets/icon.svg',
  'web/icon-180.png': 'custom/assets/icon-180.png',
};
const MANIFEST_NAME = '.tunneldesk-stage.json';

// 원작자 주소, 저작권, 다른 기기가 확인하는 서비스 이름은 바꾸지 않는다.
const KEPT_NAMES = [
  String.raw`https?:\/\/[\w.~:/?#@!$&*+,;=%-]+`,
  String.raw`\b(?:dl|updates)\.tailremote\.com`,
  'TailRemote Contributors',
  String.raw`"service", "tailremote"`,
  String.raw`"service"\) == "tailremote"`,
  String.raw`\['service'\], *'tailremote'`,
  '"service": ?"tailremote"',
  "'service': 'tailremote'",
  String.raw`\["service"\] as\? String == "tailremote"`,
];
const NAME_PATTERN = new RegExp(`${KEPT_NAMES.join('|')}|com\\.reddawn\\.tailremote|TAILREMOTE_(?:PANEL_PORT|SETTINGS_PATH|ALLOW_SW_ENCODER|TAILVISION)|TailRemote|tailremote|\\btr_sess\\b`, 'g');
// 원작자의 도메인 대신 내 GitHub 계정으로 macOS 앱을 구분한다.
const NEW_NAMES = {
  'com.reddawn.tailremote': 'io.github.ghshin.tunneldesk',
  TailRemote: 'TunnelDesk', tailremote: 'tunneldesk',
  TAILREMOTE_PANEL_PORT: 'TUNNELDESK_PANEL_PORT',
  TAILREMOTE_SETTINGS_PATH: 'TUNNELDESK_SETTINGS_PATH',
  TAILREMOTE_ALLOW_SW_ENCODER: 'TUNNELDESK_ALLOW_SW_ENCODER',
  TAILREMOTE_TAILVISION: 'TUNNELDESK_TAILVISION',
  // 쿠키는 포트를 구분하지 않아 이름이 같으면 두 앱의 로그인이 서로 풀린다. 원본이 길이를 세므로 글자 수를 유지한다.
  tr_sess: 'td_sess',
};
const MAC_DISPLAY_SOURCE = 'macos/Sources/VirtualDisplay/TVVirtualMonitor.m';
const LOCAL_PORTS = { 17581: '17591', 17582: '17592' };

const rename = (text) => text.replace(NAME_PATTERN, (match) => NEW_NAMES[match] ?? match);
const startsWithAny = (path, roots) => roots.some((root) => path.startsWith(root));
const isRenamed = (path) => startsWithAny(path, RENAMED_ROOTS) && !/\/custom\//i.test(path);

// 내 코드도 이름이 바뀐 폴더로 옮겨야 하므로 경로는 모두 바꾼다.
export const isolatePath = (path) => (startsWithAny(path, RENAMED_ROOTS) ? rename(path) : path);

export function isolate(text, path) {
  if (!isRenamed(path) || !TEXT_EXTENSIONS.has(extname(path))) return text;
  const withLocalPorts = rename(text).replace(/(?<!\d)1758[12](?!\d)/g, (port) => LOCAL_PORTS[port])
    .replace('XCTAssertEqual(preferred, 7444)', 'XCTAssertEqual(preferred, 7445)'); // 기본 포트를 확인하는 원본 테스트
  // macOS가 두 앱의 가상 디스플레이를 같은 모니터로 보지 않도록 일련번호를 다르게 한다.
  if (path === MAC_DISPLAY_SOURCE) return withLocalPorts.replace('serialNum = 1;', 'serialNum = 2;');
  return startsWithAny(path, DIRECT_PORT_ROOTS)
    ? withLocalPorts.replace(/(?<!\d)7444(?!\d)/g, '7445')
    : withLocalPorts;
}

// scripts/minify-web.py의 _compute_i18n_packs와 같은 방식이어야 한다. 다르면 --check가 실패한다.
const I18N_LOCALES = ['zh-Hans', 'zh-Hant', 'ja', 'ko', 'de', 'fr', 'es', 'pt'];
export function i18nVersion(readPack) {
  const hash = createHash('sha256');
  for (const locale of I18N_LOCALES) {
    const pack = readPack(locale);
    const sorted = Object.fromEntries(Object.keys(pack).sort().map((key) => [key, pack[key]]));
    hash.update(`${locale}\0${JSON.stringify(sorted)}\0`);
  }
  return hash.digest('hex').slice(0, 12);
}

const ALLOWED_LEFTOVERS = new RegExp(
  `${KEPT_NAMES[0]}|${KEPT_NAMES[1]}|TailRemote Contributors|\\(TailRemote |TailRemote updates|^tailremote$`, 'g');
export function findLeftovers(binary) {
  const strings = [
    ...(binary.toString('latin1').match(/[\x20-\x7e]{5,}/g) ?? []),
    ...(binary.toString('latin1').match(/(?:[\x20-\x7e]\0){5,}/g) ?? []).map((text) => text.replaceAll('\0', '')),
  ];
  return [...new Set(strings.filter((text) =>
    /127\.0\.0\.1:17581/.test(text) || /tailremote/i.test(text.replace(ALLOWED_LEFTOVERS, ''))))];
}

// 원본의 코드 모양이 바뀌면 변환 규칙이 조용히 빗나가므로, 빌드 전에 멈춰 사람이 확인하게 한다.
const EXPECTED_SERVICE_NAMES = {
  'windows/host/HostRoutes.cpp': 1, 'windows/host/Peer.cpp': 1,
  'macos/Sources/TunnelDesk/HostControllerRoutes.swift': 1,
  'macos/Sources/TunnelDesk/PeerDiscovery.swift': 2,
};
export function findStageProblems(contents) {
  const problems = Object.entries(EXPECTED_SERVICE_NAMES).flatMap(([path, expected]) => {
    const found = (contents.get(path) ?? '').match(/"tailremote"/g)?.length ?? 0;
    return found === expected ? [] : [`${path}: 서비스 이름 "tailremote"가 ${expected}개여야 하는데 ${found}개입니다.`];
  });
  if (!(contents.get(MAC_DISPLAY_SOURCE) ?? '').includes('serialNum = 2;')) {
    problems.push(`${MAC_DISPLAY_SOURCE}: 가상 디스플레이의 일련번호를 바꾸지 못했습니다.`);
  }
  for (const [path, text] of contents) {
    if (/\/custom\//i.test(path) || !/^(windows|macos|web|shared|tailrtc\/src)\//.test(path)) continue;
    if (/(?<!\d)1758\d(?!\d)/.test(text)) problems.push(`${path}: 원본의 내부 포트(1758x)가 남았습니다.`);
    if (!/^(windows\/tests|macos\/Tests)\//.test(path) && /(?<!\d)7444(?!\d)/.test(text)) problems.push(`${path}: 원본의 접속 포트(7444)가 남았습니다.`);
  }
  return problems;
}

function writeIfChanged(path, content) {
  // 바뀌지 않은 파일의 시각을 유지해야 다음 빌드가 필요한 것만 다시 컴파일한다.
  if (existsSync(path) && readFileSync(path).equals(content)) return;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function stage(repository, target) {
  const manifestPath = join(target, MANIFEST_NAME);
  const previous = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : [];
  const listed = execFileSync('git', ['ls-files', '-coz', '--exclude-standard', '--', ...STAGED_PATHS], {
    cwd: repository, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  }).split('\0').filter((path) => path && existsSync(join(repository, path)));

  const untracked = execFileSync('git', ['ls-files', '-oz', '--exclude-standard', '--', ...STAGED_PATHS], {
    cwd: repository, encoding: 'utf8',
  }).split('\0').filter(Boolean);
  if (untracked.length) console.warn(`커밋하지 않은 새 파일도 빌드에 들어갑니다: ${untracked.join(', ')}`);

  const executables = [];
  const contents = new Map(listed.map((path) => {
    const original = readFileSync(join(repository, path));
    const changed = isRenamed(path) && TEXT_EXTENSIONS.has(extname(path));
    if (path.endsWith('.sh')) executables.push(isolatePath(path));
    return [isolatePath(path), changed ? Buffer.from(isolate(original.toString('utf8'), path)) : original];
  }));
  for (const [path, icon] of Object.entries(ICONS)) {
    if (!contents.has(path)) throw new Error(`원본의 아이콘 위치가 바뀌었습니다: ${path}`);
    contents.set(path, readFileSync(join(repository, icon)));
  }
  const version = i18nVersion((locale) => JSON.parse(contents.get(`web/i18n/${locale}.json`).toString('utf8')));
  const i18nSource = contents.get('web/i18n.js').toString('utf8');
  const versionPattern = /(I18N_VERSION = ')[0-9a-f]+(')/;
  if (!versionPattern.test(i18nSource)) throw new Error('web/i18n.js에서 I18N_VERSION을 찾지 못했습니다.');
  contents.set('web/i18n.js', Buffer.from(i18nSource.replace(versionPattern, `$1${version}$2`)));

  const textContents = new Map([...contents]
    .filter(([path]) => TEXT_EXTENSIONS.has(extname(path)))
    .map(([path, content]) => [path, content.toString('utf8')]));
  const problems = findStageProblems(textContents);
  if (problems.length) throw new Error(`변환 규칙을 확인하세요.\n${problems.join('\n')}`);

  // 중간에 멈춰도 다시 실행할 수 있도록 목록을 먼저 쓴다.
  mkdirSync(target, { recursive: true });
  writeFileSync(manifestPath, JSON.stringify([...new Set([...previous, ...contents.keys()])]));
  for (const path of previous) if (!contents.has(path)) rmSync(join(target, path), { force: true });
  for (const [path, content] of contents) writeIfChanged(join(target, path), content);
  for (const path of executables) chmodSync(join(target, path), 0o755);
  writeFileSync(manifestPath, JSON.stringify([...contents.keys()]));
  return contents.size;
}

function verify(paths) {
  const problems = paths.flatMap((path) => findLeftovers(readFileSync(path)).map((text) => `${basename(path)}: ${text}`));
  if (!problems.length) {
    console.log(`원본 이름 검사 통과: ${paths.map((path) => basename(path)).join(', ')}`);
    return 0;
  }
  console.error(`원본과 겹치는 이름이 남았습니다.\n${problems.join('\n')}`);
  return 1;
}

function main(args) {
  const repository = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
  if (args[0] === '--verify' && args.length > 1) return verify(args.slice(1));
  if (args.length !== 1 || args[0].startsWith('-')) throw new Error('복사할 폴더를 지정하세요.');
  const target = resolve(args[0]);
  if (existsSync(target) && !existsSync(join(target, MANIFEST_NAME))) {
    throw new Error(`이미 있는 폴더라서 쓰지 않습니다: ${target}`);
  }
  console.log(`소스 복사 완료: 파일 ${stage(repository, target)}개, ${target}`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(`실행할 수 없습니다: ${error.message}`);
    process.exitCode = 2;
  }
}
