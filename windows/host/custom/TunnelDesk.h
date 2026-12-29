#pragma once
// TunnelDesk가 원본과 다르게 동작하는 규칙을 모은다. 이유는 custom/core-touchpoints.md에 있다.
#include "../DirectNetwork.h"
#include <string>
#include <string_view>
#include <vector>

namespace tv::custom {

inline constexpr const char* kVersion = TUNNELDESK_VERSION; // custom/version.json에서 읽는다
inline constexpr const char* kUpdatesDisabled = "TunnelDesk does not install TailRemote updates.";

// WG-001: 터널 이름은 사용자가 정하므로 드라이버가 붙이는 설명으로 판별한다.
inline bool isWireGuardAdapter(const wchar_t* description) {
    return description && std::wstring_view(description).starts_with(L"WireGuard Tunnel");
}

// WG-002: 원본의 가장 높은 순위가 0이다.
inline constexpr int kWireGuardRank = -1;

// WG-002: mDNS와 이름으로 접속한 기기는 LAN에 있을 가능성이 높으므로 WireGuard가 첫 번째여도 LAN 주소를 쓴다.
inline std::string lanFirstAddress(const std::vector<DirectInterface>& interfaces) {
    for (const auto& item : interfaces) {
        if (item.label.starts_with("LAN")) return item.address;
    }
    return interfaces.empty() ? std::string{} : interfaces.front().address;
}

// WG-003: Tailscale이 설치돼 있어도 저장된 설정이 없으면 켠다.
// 항목이 있는데 값이 깨졌으면 사용자의 선택을 알 수 없으므로 켜지 않는다.
inline DirectConfig parseDirectConfig(JsonVal root) {
    const bool damaged = root.contains("directNetwork") && !root["directNetwork"]["enabled"].isBool();
    return tv::parseDirectConfig(root, damaged);
}

// WG-002: 어댑터가 켜지고 꺼지면 순서가 바뀌므로 고른 주소를 번호가 아니라 이름표로 기억한다.
inline std::wstring chosenAddressLabel;
template <typename Address>
int chosenAddressIndex(const std::vector<Address>& addresses) {
    for (size_t i = 0; i < addresses.size(); ++i) {
        if (addresses[i].label == chosenAddressLabel) return int(i);
    }
    return 0;
}

// WG-003: 파일은 있는데 읽지 못하면 사용자가 꺼 둔 연결을 켜지 않도록 끈 상태로 본다.
inline const char* settingsFallback(bool settingsExist) {
    return settingsExist ? R"({"directNetwork":{"enabled":false}})" : "{}";
}

// WG-003: 앱이 저장한 설정에는 포트가 항상 있다. 읽지 못한 설정에 다른 값을 저장하면 접속 코드가 지워지고 꺼진 상태가 굳는다.
inline bool isSettingsFallback(JsonVal root) {
    return root["directNetwork"].isObject() && !root["directNetwork"].contains("port");
}

// WG-003: 읽을 때와 저장할 때 모두 써야, 깨진 파일을 다시 저장한 뒤에도 꺼진 상태가 유지된다.
inline std::string usableSettings(std::string text, bool settingsExist) {
    return JsonDoc::parse(text).isObject() ? text : settingsFallback(settingsExist);
}

// WG-003: savedTab은 저장된 값이 없으면 nullptr이다.
inline bool opensDirectTab(const wchar_t* savedTab) {
    return !savedTab || _wcsicmp(savedTab, L"direct") == 0;
}

// APP-001
inline std::string versionSummary(const std::string& upstreamVersion) {
    return std::string("TunnelDesk ") + kVersion + " (TailRemote " + upstreamVersion + ")";
}

} // namespace tv::custom
