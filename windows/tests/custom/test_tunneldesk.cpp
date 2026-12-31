#include "DirectNetwork.h"
#include "I18n.h"
#include "cli/Cli.h"
#include "custom/AutoLock.h"
#include "custom/TunnelDesk.h"
#include "custom/CodeLogins.h"
#include "HostInternal.h"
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
    // 읽지 못한 설정만 가려내야 정상 파일에는 기기 번호가 저장된다.
    CHECK(custom::isSettingsFallback(unreadable.root()));
    CHECK(!custom::isSettingsFallback(missing.root()));
    CHECK(!custom::isSettingsFallback(JsonDoc::parse(R"({"directNetwork":{"enabled":false,"port":7445}})").root()));
    CHECK(custom::usableSettings(R"({"a":1})", true) == R"({"a":1})");
    return 0;
}

int testCodeLoginsSurviveRestart() {
    wchar_t temp[MAX_PATH];
    CHECK(GetTempPathW(ARRAYSIZE(temp), temp));
    const auto dir = std::wstring(temp) + L"tunneldesk-logins-" + std::to_wstring(GetCurrentProcessId());
    CHECK(CreateDirectoryW(dir.c_str(), nullptr));
    const std::string first(64, 'a'), second(64, 'b');

    custom::CodeLogins unloaded;
    CHECK(!unloaded.add(first)); // 저장할 곳이 없으면 유지한다고 알리지 않는다
    host_detail::DirectAuth before;
    CHECK(before.load(dir));
    CHECK(!before.codeLogins.contains(first));
    CHECK(before.codeLogins.add(first));

    host_detail::DirectAuth after;
    CHECK(after.load(dir));
    CHECK(after.codeLogins.contains(first));
    CHECK(!after.codeLogins.contains(second));
    CHECK(!after.codeLogins.contains(""));
    CHECK(!after.codeLogins.contains(first.substr(1)));

    CHECK(DeleteFileW((dir + L"\\code-logins.txt").c_str()));
    CHECK(RemoveDirectoryW(dir.c_str()));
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

int testAutoLockTimer() {
    custom::AutoLockTimer timer;
    const auto isDue = [&](bool connected, uint64_t now) {
        if (connected) timer.sawSession(1);
        return timer.isDue(now);
    };
    CHECK(!isDue(false, 0));
    CHECK(!isDue(false, 60'000)); // 접속한 적이 없으면 잠그지 않는다
    timer.sawSession(0); // 연결에 실패한 시도
    CHECK(!timer.isDue(60'500));
    CHECK(!timer.isDue(100'500));
    CHECK(!isDue(true, 101'000));
    CHECK(!isDue(false, 102'000));
    CHECK(!isDue(false, 111'999));
    CHECK(!isDue(true, 112'000)); // 다시 접속하면 처음부터 기다린다
    CHECK(!isDue(false, 113'000));
    timer.sawSession(0); // 연결하지 못한 재접속은 잠금을 미루지 않는다
    CHECK(!timer.isDue(122'999));
    CHECK(timer.isDue(123'000));
    CHECK(timer.retry(123'000)); // 잠긴 것을 확인하지 못했으면 다시 시도한다
    CHECK(!isDue(false, 124'999));
    CHECK(isDue(false, 125'000));
    timer.done();
    CHECK(!isDue(false, 200'000)); // 사용자가 직접 푼 뒤에 다시 잠그지 않는다

    // 잠글 수 없는 PC에서는 몇 번 시도하고 그만둔다. 다음 접속에서는 처음부터 다시 한다.
    for (uint64_t start : {300'000, 400'000}) {
        CHECK(!isDue(true, start));
        int attempts = 0;
        for (uint64_t now = start + 1'000; now < start + 60'000; now += 1'000) {
            if (!isDue(false, now)) continue;
            ++attempts;
            CHECK(timer.retry(now) == (attempts < custom::kAutoLockAttempts));
        }
        CHECK(attempts == custom::kAutoLockAttempts);
    }
    return 0;
}

int testAutoLockDecision() {
    static int locks;
    locks = 0;
    const auto locked = [] { ++locks; return true; };
    const auto failed = [] { ++locks; return false; };
    CHECK(custom::tryAutoLock(JsonDoc::parse(R"({"directNetwork":{"enabled":true,"port":7445}})").root(), locked) && locks == 0);
    CHECK(custom::tryAutoLock(JsonDoc::parse(R"({"autoLock":true})").root(), locked) && locks == 1);
    CHECK(!custom::tryAutoLock(JsonDoc::parse(R"({"autoLock":true})").root(), failed) && locks == 2);
    CHECK(!custom::tryAutoLock(JsonDoc::parse(custom::settingsFallback(true)).root(), locked) && locks == 2);
    return 0;
}

int testAutoLockSetting() {
    CHECK(!custom::isAutoLockOn(JsonDoc::parse("{}").root()));
    CHECK(!custom::isAutoLockOn(JsonDoc::parse(R"({"autoLock":"yes"})").root()));
    CHECK(custom::isAutoLockOn(JsonDoc::parse(R"({"autoLock":true})").root()));
    // 서비스가 아니면 사용자 토큰을 얻지 못해 이 PC를 잠그지 않고 끝난다.
    HANDLE token = nullptr;
    DWORD session = 0;
    CHECK(ProcessIdToSessionId(GetCurrentProcessId(), &session));
    CHECK(!WTSQueryUserToken(session, &token));
    std::printf("session locked: %s\n", custom::isSessionLocked(session) ? "yes" : "no");
    CHECK(custom::lockSignedInUser());
    return 0;
}

int testAutoLockCommand() {
    static bool saved, canSave;
    saved = false;
    canSave = true;
    const custom::AutoLockStore store{[] { return saved; }, [](bool on) { if (canSave) saved = on; return canSave; }};
    const auto run = [&](std::vector<std::string> args, bool hasService) {
        args.insert(args.begin(), {std::string("tunneldesk"), std::string("auto-lock")});
        return custom::runAutoLock(args, hasService, store);
    };
    CHECK(run({"on"}, false) == 1 && !saved); // 원격으로 잠금을 풀 수 없는 PC
    CHECK(run({"on"}, true) == 0 && saved);
    CHECK(run({}, true) == 0 && saved);
    CHECK(run({"of"}, true) == 1 && saved);
    CHECK(run({"off", "x"}, true) == 1 && saved);
    CHECK(run({"off"}, false) == 0 && !saved); // 끄는 것은 언제나 된다
    canSave = false;
    CHECK(run({"on"}, true) == 1 && !saved);
    CHECK(isCliCommand({"tunneldesk", "auto-lock"}));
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
                      testDirectNetworkDefault, testCodeLoginsSurviveRestart, testFirstTab, testUpstreamUpdatesAreOff,
                      testNameAndVersions, testAutoLockTimer, testAutoLockDecision, testAutoLockSetting, testAutoLockCommand, testRealAdapters}) {
        if (test() != 0) return 1;
    }
    std::puts("test_tunneldesk: ALL PASSED");
    return 0;
}
