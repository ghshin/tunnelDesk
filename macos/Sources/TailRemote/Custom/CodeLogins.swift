import Foundation

/// APP-010: 접속 코드로 한 로그인을 호스트와 viewer를 다시 켜도 유지한다. 이유는 custom/core-touchpoints.md에 있다.
/// 쿠키와 접속 코드를 묶은 해시만 저장한다. 코드를 바꾸면 해시가 달라져 예전 로그인이 모두 풀린다.
struct CodeLogins {
    static let keptCookie = "; Max-Age=31536000" // 1년
    static let maxLogins = 32
    private static let settingsKey = "directCodeLogins"

    let settings: URL

    /// 저장하지 못하면 false. 로그인은 되고 유지만 되지 않는다.
    func add(token: String, code: String) -> Bool {
        // WG-003: 읽지 못한 설정에 저장하면 접속 코드와 신뢰한 기기가 지워진다.
        guard !CustomRules.isSettingsFallback(SettingsStore.readDictionary(from: settings)) else { return false }
        do {
            try SettingsStore.update(at: settings) { root in
                let saved = root[Self.settingsKey] as? [String] ?? []
                root[Self.settingsKey] = Array((saved + [Self.digest(token, code)]).suffix(Self.maxLogins))
            }
            return true
        } catch {
            return false
        }
    }

    func contains(token: String, code: String) -> Bool {
        let saved = SettingsStore.readDictionary(from: settings)[Self.settingsKey] as? [String] ?? []
        return saved.contains(Self.digest(token, code))
    }

    private static func digest(_ token: String, _ code: String) -> String { DirectSecret.hash(token + ":" + code) }
}

extension HostHTTPServer {
    var codeLogins: CodeLogins { CodeLogins(settings: credentials.settings) }

    /// HTTPS는 원본처럼 앱이 끝나면 풀린다. TunnelDesk의 viewer와 주소는 HTTP를 쓴다.
    func issueCodeLogin(secure: Bool) -> String {
        let token = DirectSecret.generate()
        let cookie = auth.issue(DirectAuthorization(secure: secure), token: token)
        return !secure && codeLogins.add(token: token, code: directConfig.token) ? cookie + CodeLogins.keptCookie : cookie
    }
}
