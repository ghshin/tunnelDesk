"""호스트가 번역 파일을 제공하는지 확인한다.
사용법: python tests/custom/test_i18n_http.py --host <tunneldesk-http-test.exe>
"""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'windows'))
import test_http_contract as contract

PACK = '{"conn.connect":"연결"}'.encode()


class HostedTranslations(unittest.TestCase):
    # 원본 테스트를 상속하면 모두 다시 실행되므로 필요한 도구만 빌린다.
    setUp = contract.HTTPContract.setUp
    start_host = contract.HTTPContract.start_host
    stop_host = contract.HTTPContract.stop_host
    wait = contract.HTTPContract.wait
    header = contract.HTTPContract.header
    request = contract.HTTPContract.request

    def test_serves_only_existing_packs(self):
        (self.web / 'i18n').mkdir()
        (self.web / 'i18n' / 'ko.json').write_bytes(PACK)
        status, _, body = self.request('/i18n/ko.json?v=abc')
        self.assertEqual((status, body), (200, PACK))
        for path in ['/i18n/xx.json', '/i18n/a/b.json', '/i18n/../../private.txt']:
            self.assertEqual(self.request(path)[0], 404)


if __name__ == '__main__':
    unittest.main()
