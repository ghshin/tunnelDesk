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

// WG-002: mDNS는 같은 LAN에서만 찾을 수 있으므로 WireGuard가 첫 번째여도 LAN 주소를 알린다.
inline std::string mdnsAddress(const std::vector<DirectInterface>& interfaces) {
    for (const auto& item : interfaces) {
        if (item.label.starts_with("LAN")) return item.address;
    }
    return interfaces.empty() ? std::string{} : interfaces.front().address;
}

// WG-003: Tailscale이 설치돼 있어도 저장된 설정이 없으면 켠다.
inline DirectConfig parseDirectConfig(JsonVal root) {
    return tv::parseDirectConfig(root, false);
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
