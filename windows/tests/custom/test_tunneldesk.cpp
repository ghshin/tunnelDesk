#include "DirectNetwork.h"
#include "I18n.h"
#include "custom/PanelWindow.h"
#include "custom/TunnelDesk.h"
#include "updater/Updater.h"
#include <winsock2.h>
#include <iphlpapi.h>
#include <cstdio>
#include <string>
#include <vector>

using namespace tv;

#define CHECK(cond)                                                          \
    do {                                                                     \
        if (!(cond)) {                                                       \
            std::fprintf(stderr, "FAIL: %s (%s:%d)\n", #cond, __FILE__, __LINE__); \
            return 1;                                                        \
        }                                                                    \
    } while (0)

namespace {

int testWireGuardDetection() {
    CHECK(custom::isWireGuardAdapter(L"WireGuard Tunnel"));
    CHECK(custom::isWireGuardAdapter(L"WireGuard Tunnel #2"));
    CHECK(!custom::isWireGuardAdapter(nullptr));
    CHECK(!custom::isWireGuardAdapter(L""));
    CHECK(!custom::isWireGuardAdapter(L"Tailscale Tunnel"));
    CHECK(!custom::isWireGuardAdapter(L"Hyper-V Virtual Ethernet Adapter"));
    return 0;
}

int testWireGuardComesFirst() {
    const DirectInterface lan{"Ethernet", "192.168.1.20", "LAN \xC2\xB7 192.168.1.20"};
    CHECK(custom::kWireGuardRank < directInterfaceRank(lan, IF_TYPE_ETHERNET_CSMACD, true, true));
    return 0;
}

int testNameLookupsKeepLanAddress() {
    const DirectInterface wireGuard{"office", "10.0.0.2", "VPN \xC2\xB7 10.0.0.2"};
    const DirectInterface lan{"Ethernet", "192.168.1.20", "LAN \xC2\xB7 192.168.1.20"};
    CHECK(custom::lanFirstAddress({wireGuard, lan}) == "192.168.1.20");
    CHECK(custom::lanFirstAddress({wireGuard}) == "10.0.0.2");
    CHECK(custom::lanFirstAddress({}).empty());
    CHECK(resolveDirectHostIP("my-pc:7444", "172.20.5.9", {wireGuard, lan}, {}) == "192.168.1.20");
    CHECK(resolveDirectHostIP("10.0.0.2:7444", "10.0.0.7", {wireGuard, lan}, {}) == "10.0.0.2");
    return 0;
}

int testChosenAddressSurvivesReorder() {
    struct Address { std::wstring label; };
    const std::vector<Address> all{{L"VPN"}, {L"LAN"}, {L"Private"}};
    custom::chosenAddressLabel.clear();
    CHECK(custom::chosenAddressIndex(all) == 0);
    custom::chosenAddressLabel = L"LAN";
    CHECK(custom::chosenAddressIndex(all) == 1);
    CHECK(custom::chosenAddressIndex(std::vector<Address>{{L"LAN"}, {L"Private"}}) == 0);
    CHECK(custom::chosenAddressIndex(std::vector<Address>{{L"VPN"}, {L"Private"}}) == 0);
    return 0;
}

int testDirectNetworkDefault() {
    auto unset = JsonDoc::parse("{}");
    CHECK(custom::parseDirectConfig(unset.root()).enabled);

    auto turnedOff = JsonDoc::parse(R"({"directNetwork":{"enabled":false,"port":8444,"token":"A3K9M7"}})");
    const auto saved = custom::parseDirectConfig(turnedOff.root());
    CHECK(!saved.enabled);
    CHECK(saved.port == 8444);
    CHECK(saved.token == "A3K9M7");

    for (const char* damaged : {R"({"directNetwork":{"enabled":"no"}})", R"({"directNetwork":{"port":8444}})", R"({"directNetwork":null})"}) {
        CHECK(!custom::parseDirectConfig(JsonDoc::parse(damaged).root()).enabled);
    }

    auto unreadable = JsonDoc::parse(custom::settingsFallback(true));
    CHECK(!custom::parseDirectConfig(unreadable.root()).enabled);
    auto missing = JsonDoc::parse(custom::settingsFallback(false));
    CHECK(custom::parseDirectConfig(missing.root()).enabled);

    // 깨진 파일에 다른 항목을 저장한 뒤 다시 읽어도 꺼져 있어야 한다.
    auto repaired = MutJsonDoc::parseObjectOrEmpty(custom::usableSettings("{broken", true));
    repaired.root().set("other", true);
    CHECK(!custom::parseDirectConfig(JsonDoc::parse(repaired.dump()).root()).enabled);
    CHECK(custom::usableSettings("", false) == "{}");
    CHECK(custom::usableSettings(R"({"a":1})", true) == R"({"a":1})");
    return 0;
}

int testFirstTab() {
    CHECK(custom::opensDirectTab(nullptr));
    CHECK(custom::opensDirectTab(L"direct"));
    CHECK(!custom::opensDirectTab(L"tailscale"));
    return 0;
}

int testUpstreamUpdatesAreOff() {
    const auto automatic = updater::checkForUpdates("ko", false, "");
    CHECK(!automatic.ok);
    CHECK(!automatic.updateAvailable);
    CHECK(automatic.error == custom::kUpdatesDisabled);
    const auto manual = updater::checkForUpdates("ko", true, "");
    CHECK(manual.error == custom::kUpdatesDisabled);
    return 0;
}

int testNameAndVersions() {
    CHECK(i18n::tr("ko", i18n::Key::AppTitle) == L"TunnelDesk");
    CHECK(i18n::tr("en", i18n::Key::AppTitle) == L"TunnelDesk");
    CHECK(i18n::tr("ko", i18n::Key::TrayOpen) == L"TunnelDesk \uC5F4\uAE30");
    for (const char* language : {"en", "zh-Hans", "zh-Hant", "ja", "ko", "de", "fr", "es", "pt"}) {
        for (int key = 0; key < int(i18n::Key::Count); ++key) {
            CHECK(i18n::tr(language, i18n::Key(key)).find(L"TailRemote") == std::wstring::npos);
        }
    }
    const std::string version = custom::kVersion;
    CHECK(!version.empty() && version.find_first_not_of("0123456789.") == std::string::npos);
    CHECK(custom::versionSummary("2.4.0") == "TunnelDesk " + version + " (TailRemote 2.4.0)");
    return 0;
}

int testQuitClosesPanelWindow() {
    constexpr auto className = L"TunnelDesk.TestPanel";
    static bool closed = false;
    WNDCLASSW windowClass{};
    windowClass.hInstance = GetModuleHandleW(nullptr);
    windowClass.lpszClassName = className;
    windowClass.lpfnWndProc = [](HWND window, UINT message, WPARAM w, LPARAM l) -> LRESULT {
        if (message == WM_CLOSE) closed = true;
        return DefWindowProcW(window, message, w, l);
    };
    CHECK(RegisterClassW(&windowClass) != 0);

    custom::closePanelWindow(className); // 창이 없어도 문제없어야 한다.
    HWND window = CreateWindowW(className, L"", 0, 0, 0, 0, 0, nullptr, nullptr, windowClass.hInstance, nullptr);
    CHECK(window != nullptr);
    custom::closePanelWindow(className);
    MSG message{};
    while (PeekMessageW(&message, nullptr, 0, 0, PM_REMOVE)) DispatchMessageW(&message);
    CHECK(closed);
    CHECK(!IsWindow(window));
    return 0;
}

// 이 PC에 켜진 WireGuard가 있으면 실제 목록의 첫 번째인지 확인한다. 주소와 이름은 출력하지 않는다.
int testRealAdapters() {
    ULONG size = 65536;
    std::vector<unsigned char> buffer(size);
    auto* adapters = reinterpret_cast<PIP_ADAPTER_ADDRESSES>(buffer.data());
    CHECK(GetAdaptersAddresses(AF_INET, 0, nullptr, adapters, &size) == NO_ERROR);
    for (auto* adapter = adapters; adapter; adapter = adapter->Next) {
        if (adapter->OperStatus != IfOperStatusUp || !adapter->FirstUnicastAddress) continue;
        if (!custom::isWireGuardAdapter(adapter->Description)) continue;
        const auto interfaces = listDirectInterfaces();
        CHECK(!interfaces.empty());
        CHECK(interfaces.front().label.starts_with("VPN"));
        std::puts("real adapter check: WireGuard is first");
        return 0;
    }
    std::puts("real adapter check: SKIPPED (no active WireGuard adapter)");
    return 0;
}

} // namespace

int main() {
    for (auto test : {testWireGuardDetection, testWireGuardComesFirst, testNameLookupsKeepLanAddress, testChosenAddressSurvivesReorder,
                      testDirectNetworkDefault, testFirstTab, testUpstreamUpdatesAreOff,
                      testNameAndVersions, testQuitClosesPanelWindow, testRealAdapters}) {
        if (test() != 0) return 1;
    }
    std::puts("test_tunneldesk: ALL PASSED");
    return 0;
}
