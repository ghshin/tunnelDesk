import Foundation
import XCTest
@testable import TunnelDesk

/// 이름을 바꾼 복사본에서만 컴파일된다. custom/scripts/build-macos.sh --tests로 실행한다.
final class CustomRulesTests: XCTestCase {
    private let wireGuard = DirectNetworkInterface(name: "utun4", address: "10.0.0.2", label: "VPN · 10.0.0.2")
    private let tailscale = DirectNetworkInterface(name: "utun5", address: "100.64.0.2", label: "VPN · 100.64.0.2")
    private let lan = DirectNetworkInterface(name: "en0", address: "192.168.1.20", label: "LAN · 192.168.1.20")

    func testPrefersVPNButNotTailscale() {
        XCTAssertTrue(CustomRules.isPreferredVPN(wireGuard))
        XCTAssertFalse(CustomRules.isPreferredVPN(tailscale))
        XCTAssertFalse(CustomRules.isPreferredVPN(lan))
        XCTAssertEqual(DirectNetwork.sortRank(wireGuard), CustomRules.preferredVPNRank)
        XCTAssertLessThan(DirectNetwork.sortRank(wireGuard), DirectNetwork.sortRank(lan))
        XCTAssertLessThan(DirectNetwork.sortRank(lan), DirectNetwork.sortRank(tailscale))
    }

    func testNameLookupsKeepLANAddress() {
        XCTAssertEqual(CustomRules.lanFirstAddress([wireGuard, lan]), lan.address)
        XCTAssertEqual(CustomRules.lanFirstAddress([wireGuard]), wireGuard.address)
        XCTAssertNil(CustomRules.lanFirstAddress([]))
        XCTAssertEqual(
            DirectNetwork.resolveHostIP(
                hostHeader: "my-mac.local:7445", clientIP: "172.20.5.9", active: [wireGuard, lan], linkLocal: []
            ),
            lan.address
        )
        XCTAssertEqual(
            DirectNetwork.resolveHostIP(
                hostHeader: "10.0.0.2:7445", clientIP: "10.0.0.7", active: [wireGuard, lan], linkLocal: []
            ),
            wireGuard.address
        )
    }

    func testDirectNetworkIsOnUnlessTurnedOffOrUnreadable() throws {
        let directory = FileManager.default.temporaryDirectory
            .appendingPathComponent("tunneldesk-rules-\(UUID().uuidString)", isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directory) }
        let file = directory.appendingPathComponent("settings.json")
        XCTAssertTrue(SettingsStore.loadDirectNetwork(from: file).enabled)

        try SettingsStore.saveDirectNetwork(DirectNetworkConfig(enabled: false, port: 8444, token: "A3K9M7"), to: file)
        XCTAssertFalse(SettingsStore.loadDirectNetwork(from: file).enabled)

        for damaged in ["{\"directNetwork\":{\"enabled\":\"no\"}}", "{\"directNetwork\":null}"] {
            try Data(damaged.utf8).write(to: file)
            XCTAssertFalse(SettingsStore.loadDirectNetwork(from: file).enabled)
        }

        // 깨진 파일에 다른 항목을 저장한 뒤 다시 읽어도 꺼져 있어야 한다.
        try Data("{broken".utf8).write(to: file)
        XCTAssertFalse(SettingsStore.loadDirectNetwork(from: file).enabled)
        // 앱이 시작할 때 저장하는 기기 번호가 읽지 못한 설정을 덮어쓰면 안 된다.
        // 번호가 없으면 직접 연결을 다시 켤 수 없으므로, 저장하지 않고 앱이 끝날 때까지만 쓴다.
        let temporaryID = SettingsStore.loadOrCreateDeviceID(from: file)
        XCTAssertTrue(SettingsStore.isValidDeviceID(temporaryID))
        XCTAssertEqual(SettingsStore.loadOrCreateDeviceID(from: file), temporaryID)
        XCTAssertEqual(try Data(contentsOf: file), Data("{broken".utf8))
        try SettingsStore.update(at: file) { $0["other"] = true }
        XCTAssertFalse(SettingsStore.loadDirectNetwork(from: file).enabled)
    }

    func testDamagedIdentityIsCreatedAgain() throws {
        let directory = FileManager.default.temporaryDirectory
            .appendingPathComponent("tunneldesk-identity-\(UUID().uuidString)", isDirectory: true)
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: directory) }
        let settings = directory.appendingPathComponent("settings.json")
        try Data("{broken".utf8).write(to: directory.appendingPathComponent("direct-identity.json"))
        let created = try DirectIdentity(settings: settings)
        XCTAssertEqual(try DirectIdentity(settings: settings).hostKey, created.hostKey)
    }

    func testCodeLoginsAreBoundToTheCode() throws {
        let directory = FileManager.default.temporaryDirectory
            .appendingPathComponent("tunneldesk-logins-\(UUID().uuidString)", isDirectory: true)
        defer { try? FileManager.default.removeItem(at: directory) }
        let logins = CodeLogins(settings: directory.appendingPathComponent("settings.json"))
        let tokens = (0...CodeLogins.maxLogins).map { _ in DirectSecret.generate() }
        for token in tokens { XCTAssertTrue(logins.add(token: token, code: "A3K9M7")) }
        XCTAssertTrue(logins.contains(token: tokens[1], code: "A3K9M7"))
        XCTAssertFalse(logins.contains(token: tokens[1], code: "A4K9M7"))
        XCTAssertFalse(logins.contains(token: tokens[0], code: "A3K9M7"), "가장 오래된 것부터 지운다")
        XCTAssertFalse(try String(contentsOf: logins.settings, encoding: .utf8).contains(tokens[1]))

        try Data("{broken".utf8).write(to: logins.settings)
        XCTAssertFalse(logins.add(token: tokens[1], code: "A3K9M7"))
        XCTAssertEqual(try Data(contentsOf: logins.settings), Data("{broken".utf8))
    }

    func testFirstTab() {
        XCTAssertTrue(CustomRules.opensDirectTab(savedTab: nil))
        XCTAssertTrue(CustomRules.opensDirectTab(savedTab: "direct"))
        XCTAssertFalse(CustomRules.opensDirectTab(savedTab: "tailscale"))
    }

    @MainActor
    func testUpstreamUpdatesAreOff() async {
        let error = await AppUpdater.shared.checkForUpdates(manual: true, showAlerts: false)
        XCTAssertEqual(error, CustomRules.updatesDisabled)
        XCTAssertFalse(AppUpdater.shared.installAvailableForRemote())
    }

    func testAppNameIsSeparate() {
        XCTAssertEqual(InstalledAppBundle.expectedBundleIdentifier, "io.github.ghshin.tunneldesk")
        XCTAssertEqual(DirectNetworkConfig.defaultPort, 7445)
        XCTAssertEqual(TSAccess.localPort, 17591)
        XCTAssertEqual(CustomRules.versionSummary(upstream: "2.4.0"), "TunnelDesk \(CustomRules.version) (TailRemote 2.4.0)")
    }
}
