# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow"]
# ///
"""icon.svg에서 앱 아이콘을 만든다. Windows에서 Microsoft Edge로 그린다.
사용법: uv run custom/scripts/make-icons.py <icon.svg가 있는 폴더> [--ico-only]
"""
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

EDGE = Path(os.environ["ProgramFiles(x86)"]) / "Microsoft/Edge/Application/msedge.exe"
MASTER_SIZE = 1024
ICO_SIZES = [16, 20, 24, 32, 40, 48, 64, 128, 256]
TOUCH_ICON_SIZE = 180


def render(svg: str) -> Image.Image:
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
        page, picture = Path(folder, "icon.html"), Path(folder, "icon.png")
        page.write_text(
            "<!doctype html><meta charset=utf-8><style>*{margin:0}"
            f"svg{{display:block;width:{MASTER_SIZE}px;height:{MASTER_SIZE}px}}</style>{svg}",
            encoding="utf-8",
        )
        subprocess.run(
            [EDGE, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
             "--default-background-color=00000000", f"--user-data-dir={folder}\\profile",
             f"--window-size={MASTER_SIZE},{MASTER_SIZE}", f"--screenshot={picture}", page.as_uri()],
            check=True, capture_output=True, timeout=60,
        )
        return Image.open(picture).convert("RGBA").copy()


def main() -> None:
    folder = Path(sys.argv[1])
    svg = (folder / "icon.svg").read_text(encoding="utf-8")
    master = render(svg)
    if master.size != (MASTER_SIZE, MASTER_SIZE) or master.getpixel((0, 0))[3] != 0:
        raise SystemExit("그림의 크기나 투명한 배경이 예상과 다릅니다.")
    frames = [master.resize((size, size), Image.Resampling.LANCZOS) for size in ICO_SIZES]
    frames[-1].save(folder / "icon.ico", sizes=[(size, size) for size in ICO_SIZES], append_images=frames[:-1])
    if "--ico-only" in sys.argv:
        return
    master.save(folder / "icon.icns")
    # iPhone은 투명한 부분을 검게 칠하고 모서리를 스스로 깎으므로 배경을 끝까지 채운다.
    full, count = re.subn(r'<rect x="16" y="16" width="224" height="224" rx="54"', '<rect width="256" height="256"', svg)
    if count != 2:
        raise SystemExit("icon.svg에서 배경 사각형을 찾지 못했습니다.")
    touch = render(full).resize((TOUCH_ICON_SIZE, TOUCH_ICON_SIZE), Image.Resampling.LANCZOS)
    touch.convert("RGB").save(folder / "icon-180.png", optimize=True)


main()
