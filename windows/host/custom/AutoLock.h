#pragma once
// APP-009: 마지막 원격 접속이 끝나면 Windows를 잠근다. 이유는 custom/core-touchpoints.md에 있다.
#include "../SettingsStore.h"
#include <windows.h>
#include <wtsapi32.h>
#include <cstdint>
#include <cstdio>
#include <string>
#include <vector>

namespace tv::custom {

inline constexpr const char* kAutoLockSetting = "autoLock";
inline constexpr uint64_t kAutoLockDelayMs = 10'000; // 새로 고침이나 짧은 끊김에는 잠그지 않는다

class AutoLockTimer {
public:
    // 접속이 있다가 모두 끊긴 채 대기 시간이 지나면 true다. done()을 부를 때까지 계속 true라서 실패하면 다시 시도한다.
    bool isDue(bool hasSessions, uint64_t nowMs) {
        if (hasSessions) {
            hadSession_ = true;
            isIdle_ = false;
            return false;
        }
        if (!hadSession_) return false;
        if (!isIdle_) {
            isIdle_ = true;
            idleSinceMs_ = nowMs;
        }
        return nowMs - idleSinceMs_ >= kAutoLockDelayMs;
    }
    void done() { hadSession_ = isIdle_ = false; }

private:
    bool hadSession_ = false;
    bool isIdle_ = false;
    uint64_t idleSinceMs_ = 0;
};

inline bool isAutoLockOn(JsonVal settings) { return settings.boolean(kAutoLockSetting, false); }

// 다시 시도해야 하면 false다.
// SYSTEM에서 LockWorkStation을 부르지 않고, 로그인한 사용자의 권한으로 실행한다. 서비스로 실행 중이 아니면 사용자의
// 토큰을 얻을 수 없어 잠그지 않는다. 그런 PC는 잠금 화면에 원격으로 접속할 수 없어 잠그면 다시 들어가지 못한다.
inline bool lockSignedInUser() {
    DWORD session = 0;
    HANDLE user = nullptr;
    if (!ProcessIdToSessionId(GetCurrentProcessId(), &session) || !WTSQueryUserToken(session, &user)) return true;
    wchar_t system[MAX_PATH]{};
    GetSystemDirectoryW(system, MAX_PATH);
    const std::wstring program = std::wstring(system) + L"\\rundll32.exe";
    std::wstring command = L"\"" + program + L"\" user32.dll,LockWorkStation";
    wchar_t desktop[] = L"winsta0\\default";
    STARTUPINFOW startup{sizeof(startup)};
    startup.lpDesktop = desktop;
    PROCESS_INFORMATION process{};
    const BOOL started = CreateProcessAsUserW(user, program.c_str(), command.data(), nullptr, nullptr, FALSE,
                                              CREATE_NO_WINDOW, nullptr, system, &startup, &process);
    CloseHandle(user);
    if (!started) return false;
    CloseHandle(process.hThread);
    CloseHandle(process.hProcess);
    return true;
}

// 접속 수를 확인할 때마다 부른다. 설정은 잠글 때 읽으므로 켜고 끈 것이 바로 반영된다.
inline void updateAutoLock(AutoLockTimer& timer, bool hasSessions) {
    if (!timer.isDue(hasSessions, GetTickCount64())) return;
    const auto settings = settings::read();
    if (!isAutoLockOn(settings.root()) || lockSignedInUser()) timer.done();
}

// 테스트에서 이 PC의 설정을 건드리지 않게 나눴다.
struct AutoLockStore {
    bool (*load)() = [] {
        const auto settings = settings::read();
        return isAutoLockOn(settings.root());
    };
    bool (*save)(bool on) = [](bool on) {
        return settings::update([on](MutJsonVal root) { root.set(kAutoLockSetting, on); });
    };
};

inline int runAutoLock(const std::vector<std::string>& args, bool hasService, const AutoLockStore& store = {}) {
    const std::string action = args.size() > 2 ? args[2] : "";
    if (args.size() > 3 || (!action.empty() && action != "on" && action != "off")) {
        std::fputs("Usage: tunneldesk auto-lock [on|off]\n", stderr);
        return 1;
    }
    if (action == "on" && !hasService) {
        std::fputs("Auto-lock needs Remote unlock. Without it you could not sign back in remotely.\n"
                   "Turn on Remote unlock in the TunnelDesk window first.\n", stderr);
        return 1;
    }
    if (!action.empty() && !store.save(action == "on")) {
        std::fputs("Could not save the setting.\n", stderr);
        return 1;
    }
    const bool on = store.load();
    std::fprintf(stdout, "Auto-lock: %s\n", !on ? "off" : hasService ? "on" : "on, but inactive until Remote unlock is turned on");
    return 0;
}

} // namespace tv::custom
