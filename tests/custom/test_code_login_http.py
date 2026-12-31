"""APP-010: 접속 코드로 한 로그인이 호스트를 다시 켜도 유지되는지 확인한다.
사용법: python tests/custom/test_code_login_http.py --host <tunneldesk-http-test.exe>
"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'windows'))
import test_http_contract as contract

KEPT = '; Max-Age=31536000'
MAX_LOGINS = 32


class KeptCodeLogins(unittest.TestCase):
    # 원본 테스트를 상속하면 모두 다시 실행되므로 필요한 도구만 빌린다.
    for name in ['setUp', 'start_host', 'stop_host', 'wait', 'header', 'request', 'post', 'direct', 'enable',
                 'api', 'session', 'login', 'tray', 'pair']:
        locals()[name] = getattr(contract.HTTPContract, name)
    del name

    def status(self, cookie, port):
        return self.request('/api/device', headers=cookie, port=port)[0]

    def restart(self):
        # 시험용 호스트는 설정을 저장하지 않아 다시 켤 때마다 접속 코드가 바뀐다.
        self.stop_host()
        self.start_host()
        return self.enable()

    def test_survives_turning_direct_off_and_on(self):
        port, code = self.enable()
        cookie = self.login(port, code)
        self.direct(enabled=False)
        port = contract.unused_port()
        self.assertEqual(self.direct(port)['token'], code)
        self.assertEqual(self.status(cookie, port), 200)

    def test_new_code_ends_every_login(self):
        port, code = self.enable()
        by_code, by_link = self.login(port, code), self.session(self.request('/T/' + code, port=port))
        self.direct(port, rotateToken=True)
        for cookie in (by_code, by_link):
            self.assertEqual(self.status(cookie, port), 401)
        port, _ = self.restart()
        self.assertEqual(self.status(by_code, port), 401)

    def test_only_kept_logins_get_a_lifetime(self):
        port, code = self.enable()
        auth = {'method': 'code', 'code': code}
        self.assertTrue(self.api(port, 'auth', auth)[1]['set-cookie'].endswith(KEPT))
        self.assertTrue(self.request('/T/' + code, port=port)[1]['set-cookie'].endswith(KEPT))
        self.assertTrue(self.pair(port, 'persistent')[1]['set-cookie'].endswith(KEPT))
        self.assertNotIn('Max-Age', self.pair(port, 'once')[1]['set-cookie'])
        self.assertNotIn('Max-Age', self.api(port, 'auth', auth, True)[1]['set-cookie'])

    def test_store_has_no_secrets_and_is_bounded(self):
        port, code = self.enable()
        cookies = [self.login(port, code) for _ in range(MAX_LOGINS + 2)]
        stored = (self.root / 'code-logins.txt').read_text()
        self.assertEqual(len(stored.split()), MAX_LOGINS)
        self.assertNotIn(code, stored.split())
        for cookie in cookies:
            self.assertNotIn(cookie['Cookie'].split('=')[1], stored)


if __name__ == '__main__':
    unittest.main()
