#pragma once
// APP-009: 마지막 원격 접속이 끝나면 Windows를 잠근다. 이유는 custom/core-touchpoints.md에 있다.
#include "../SettingsStore.h"
#include "TunnelDesk.h"
#include <windows.h>
#include <wtsapi32.h>
#include <cstdint>
#include <cstdio>
#include <string>
#include <utility>
#include <vector>

namespace tv::custom {

inline constexpr const char* kAutoLockSetting = "autoLock";
inline constexpr uint64_t kAutoLockDelayMs = 10'000; // 새로 고침이나 짧은 끊김에는 잠그지 않는다
inline constexpr uint64_t kAutoLockRetryMs = 2'000;
inline constexpr int kAutoLockAttempts = 5; // 회사 정책 등으로 잠글 수 없는 PC에서 끝없이 시도하지 않는다

class AutoLockTimer {
public:
    // 세션을 확인할 때마다 부른다. 연결에 실패한 시도는 접속이 아니므로, 원격 화면이 뜬 적 없는 PC를 잠그지 않는다.
    void sawSession(uint64_t connectedAtMs) { sawConnected_ |= connectedAtMs != 0; }
    // 접속이 있다가 모두 끊긴 채 대기 시간이 지나면 true다. 그때마다 done()이나 retry()를 부른다.
    bool isDue(uint64_t nowMs) {
        if (std::exchange(sawConnected_, false)) {
            hadSession_ = true;
            isIdle_ = false;
            return false;
        }
        if (!hadSession_) return false;
        if (!isIdle_) {
            isIdle_ = true;
            attempts_ = 0;
            nextAttemptMs_ = nowMs + kAutoLockDelayMs;
        }
        return nowMs >= nextAttemptMs_;
    }
    void done() { hadSession_ = isIdle_ = false; }
    // 더 시도하지 않으면 false다.
    bool retry(uint64_t nowMs) {
        nextAttemptMs_ = nowMs + kAutoLockRetryMs;
        if (++attempts_ < kAutoLockAttempts) return true;
        done();
        return false;
    }

private:
    bool sawConnected_ = false;
    bool hadSession_ = false;
    bool isIdle_ = false;
    int attempts_ = 0;
    uint64_t nextAttemptMs_ = 0;
};

inline bool isAutoLockOn(JsonVal settings) { return settings.boolean(kAutoLockSetting, false); }

inline bool isSessionLocked(DWORD session) {
    WTSINFOEXW* info = nullptr;
    DWORD size = 0;
    if (!WTSQuerySessionInformationW(WTS_CURRENT_SERVER_HANDLE, session, WTSSessionInfoEx,
                                     reinterpret_cast<LPWSTR*>(&info), &size)) return false;
    const bool locked = info->Level == 1 && info->Data.WTSInfoExLevel1.SessionFlags == WTS_SESSIONSTATE_LOCK;
    WTSFreeMemory(info);
    return locked;
}

// 잠긴 것을 확인했거나 잠글 것이 없으면 true다. 잠금은 바로 끝나지 않으므로 요청한 뒤에는 false이고, 다음에 확인한다.
// SYSTEM에서 LockWorkStation을 부르지 않고, 로그인한 사용자의 권한으로 실행한다. 서비스로 실행 중이 아니면 사용자의
// 토큰을 얻을 수 없어 잠그지 않는다. 그런 PC는 잠금 화면에 원격으로 접속할 수 없어 잠그면 다시 들어가지 못한다.
inline bool lockSignedInUser() {
    DWORD session = 0;
    HANDLE user = nullptr;
    if (!ProcessIdToSessionId(GetCurrentProcessId(), &session)) return false;
    if (isSessionLocked(session)) return true;
    if (!WTSQueryUserToken(session, &user)) {
        const DWORD error = GetLastError();
        return error == ERROR_PRIVILEGE_NOT_HELD || error == ERROR_NO_TOKEN; // 서비스가 아니거나 로그인한 사용자가 없다
    }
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
    if (started) {
        CloseHandle(process.hThread);
        CloseHandle(process.hProcess);
    }
    return false;
}

// 끝났으면 true, 다시 시도해야 하면 false다. 설정을 읽지 못한 것은 꺼진 것과 다르므로 다시 읽는다.
inline bool tryAutoLock(JsonVal settings, bool (*lock)()) {
    return isAutoLockOn(settings) ? lock() : !isSettingsFallback(settings);
}

// 모든 세션에 sawSession을 부른 뒤에 부른다. 설정은 잠글 때 읽으므로 켜고 끈 것이 바로 반영된다.
inline void updateAutoLock(AutoLockTimer& timer) {
    const uint64_t now = GetTickCount64();
    if (!timer.isDue(now)) return;
    const auto settings = settings::read();
    if (tryAutoLock(settings.root(), lockSignedInUser)) timer.done();
    else if (!timer.retry(now)) OutputDebugStringW(L"TunnelDesk: could not lock Windows after the remote session ended\n");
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
