#pragma once
#include <windows.h>

namespace tv::custom {

// APP-004: 앱 창은 별도 프로세스라서 트레이를 종료해도 남는다. 닫으라고 요청만 하고 기다리지 않는다.
inline void closePanelWindow(const wchar_t* windowClass) {
    if (HWND panelWindow = FindWindowW(windowClass, nullptr)) PostMessageW(panelWindow, WM_CLOSE, 0, 0);
}

} // namespace tv::custom
