"""Place this directory inside DundarAI. Start the original app with an opt-in video tool."""
from pathlib import Path
from urllib.parse import urlsplit
import sys

HERE = Path(__file__).resolve().parent


def connect(host):
    base = host.Istek
    helper = (HERE / "button.js").read_bytes()
    editor = (HERE / "SahneKit.html").read_bytes()

    class VideoRequest(base):
        def gonder(self, kod, yanit, tur="application/json; charset=utf-8"):
            if kod == 200 and urlsplit(self.path).path == "/uygulama.js":
                yanit += b"\n;\n" + helper
            super().gonder(kod, yanit, tur)

        def do_GET(self):
            if urlsplit(self.path).path != "/sahnekit.html":
                return super().do_GET()
            if not self.kontrol():
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Content-Security-Policy", "frame-ancestors 'none'")
            self.send_header("Content-Length", str(len(editor)))
            self.end_headers()
            self.wfile.write(editor)

    host.Istek = VideoRequest


def main():
    root = HERE.parent
    if not all((root / f).is_file() for f in ("baslat.py", "web/uygulama.js", "ayarlar.py")):
        raise SystemExit("SahneKit klasörünü Anadolu 1 içindeki baslat.py ile aynı dizine taşı.")
    sys.path.insert(0, str(root))
    import baslat

    if getattr(baslat, "MODEL_ID", None) != "dundarai-anadolu-1":
        raise SystemExit("Bu eklenti DundarAI Anadolu 1 için hazırlandı.")
    connect(baslat)
    baslat.main()


if __name__ == "__main__":
    main()
