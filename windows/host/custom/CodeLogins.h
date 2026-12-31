#pragma once
// APP-010: 접속 코드로 한 로그인을 호스트와 viewer를 다시 켜도 유지한다. 이유는 custom/core-touchpoints.md에 있다.
#include "../SettingsStore.h"
#include "../WinFs.h"
#include <algorithm>
#include <string>

namespace tv::custom {

inline constexpr const char* kKeptCookie = "; Max-Age=31536000"; // 1년

// 쿠키와 접속 코드를 묶은 해시만 저장한다. 코드를 바꾸면 해시가 달라져 예전 로그인이 모두 풀린다.
class CodeLogins {
public:
    static constexpr size_t kMaxLogins = 32;
    static constexpr size_t kDigestLength = 64;

    static std::string secret(const std::string& cookie, const std::string& code) { return cookie + ":" + code; }

    void load(const std::wstring& dir) {
        path_ = fs::join(dir, L"code-logins.txt");
        lines_.clear();
        settings::readPrivateFile(path_, lines_);
    }

    bool contains(const std::string& digest) const {
        return digest.size() == kDigestLength && lines_.find(digest + "\n") != std::string::npos;
    }

    // 저장하지 못하면 false. 로그인은 되고 유지만 되지 않는다.
    bool add(const std::string& digest) {
        if (path_.empty() || digest.size() != kDigestLength) return false;
        auto next = lines_ + digest + "\n";
        for (auto count = std::count(next.begin(), next.end(), '\n'); count > std::ptrdiff_t(kMaxLogins); --count) {
            next.erase(0, next.find('\n') + 1);
        }
        if (!settings::writePrivateFile(path_, next)) return false;
        lines_ = std::move(next);
        return true;
    }

private:
    std::wstring path_;
    std::string lines_; // 오래된 순서로 한 줄에 하나
};

} // namespace tv::custom
