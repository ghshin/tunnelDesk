import Foundation

/// TunnelDesk가 원본과 다르게 동작하는 규칙을 모은다. 이유는 custom/core-touchpoints.md에 있다.
/// 빌드할 때 모듈 이름이 TunnelDesk가 되므로 같은 이름의 타입을 만들지 않는다.
enum CustomRules {
    /// APP-001: custom/version.json과 같아야 한다. tests/custom/mac-version.test.mjs가 확인한다.
    static let version = "0.1.0"
    static let updatesDisabled = "TunnelDesk does not install TailRemote updates."

    static func versionSummary(upstream: String) -> String {
        "TunnelDesk \(version) (TailRemote \(upstream))"
    }

    /// WG-002: 원본의 가장 높은 순위가 0이다.
    static let preferredVPNRank = -1

    /// WG-002: macOS의 utun 이름만으로는 WireGuard와 다른 VPN을 구분할 수 없어 Tailscale 대역만 제외한다.
    static func isPreferredVPN(_ item: DirectNetworkInterface) -> Bool {
        item.label.hasPrefix("VPN") && !isTailscaleAddress(item.address)
    }

    private static func isTailscaleAddress(_ address: String) -> Bool {
        let parts = address.split(separator: ".").compactMap { Int($0) }
        return parts.count == 4 && parts[0] == 100 && (64...127).contains(parts[1])
    }

    /// WG-002: 자동 검색과 이름으로 접속한 기기는 LAN에 있을 가능성이 높으므로 VPN이 첫 번째여도 LAN 주소를 쓴다.
    static func lanFirstAddress(_ interfaces: [DirectNetworkInterface]) -> String? {
        (interfaces.first(where: { $0.label.hasPrefix("LAN") }) ?? interfaces.first)?.address
    }

    /// WG-003: 저장된 값이 없으면 LAN / VPN 탭을 연다.
    static func opensDirectTab(savedTab: String?) -> Bool {
        savedTab == nil || savedTab == "direct"
    }

    /// WG-003: 파일은 있는데 읽지 못하면 사용자가 꺼 둔 연결을 켜지 않도록 끈 상태로 본다.
    static func settingsFallback(fileExists: Bool) -> [String: Any] {
        fileExists ? ["directNetwork": ["enabled": false]] : [:]
    }

    /// WG-003: DirectIdentity가 쓰는 파일 이름과 같아야 한다.
    static let identityFileName = "direct-identity.json"

    /// WG-003: 앱이 저장한 설정에는 포트가 항상 있다. 읽지 못한 설정에 다른 값을 저장하면 접속 코드가 지워지고 꺼진 상태가 굳는다.
    static func isSettingsFallback(_ root: [String: Any]) -> Bool {
        guard let direct = root["directNetwork"] as? [String: Any] else { return false }
        return direct["port"] == nil
    }
}
