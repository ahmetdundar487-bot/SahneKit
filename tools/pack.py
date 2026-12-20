"""Rebuild the editor and two local desktop adapters without third-party packagers."""
import json
import os
from pathlib import Path
import shutil
import subprocess
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
MANIFEST = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))


def archive(target, entries):
    with ZipFile(target, "w") as zf:
        for name, source in sorted(entries.items()):
            info = ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            info.compress_type = ZIP_DEFLATED
            zf.writestr(info, source.read_bytes(), compresslevel=9)
    with ZipFile(target) as zf:
        assert zf.testzip() is None


def pack():
    if not shutil.which("node"):
        raise SystemExit("Node.js 18+ is needed to rebuild the portable editor.")
    subprocess.run(["node", "server/bundle.js"], cwd=ROOT, check=True)
    editor = DIST / "SahneKit.html"
    names = [
        "manifest.json", "icon.png", "LICENSE", "server/index.js", "server/bundle.js",
        "engine/project.js", "engine/paint.js", "engine/audio.js",
        "studio/template.html", "studio/studio.css", "studio/app.js", "studio/mp4.js",
    ]
    assert MANIFEST["server"]["entry_point"] in names
    assert MANIFEST["icon"] in names
    assert MANIFEST["version"] == json.loads((ROOT / "package.json").read_text(encoding="utf-8"))["version"]
    archive(DIST / "SahneKit.mcpb", {k: ROOT / k for k in names})
    items = {
        "SahneKit/" + k: ROOT / "anadolu" / k
        for k in ("SahneKit.py", "BASLAT.bat", "button.js")
    }
    items.update({"SahneKit/SahneKit.html": editor, "SahneKit/LICENSE": ROOT / "LICENSE"})
    archive(DIST / "SahneKit-Anadolu.zip", items)
    print("Built", os.path.relpath(DIST, ROOT))


if __name__ == "__main__":
    pack()
