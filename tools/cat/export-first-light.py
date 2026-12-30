"""Make an offline First Light source folder from a Bellweather checkout."""
import re
import shutil
import subprocess
import sys
from pathlib import Path

repo = Path(__file__).resolve().parents[2]
out = Path(sys.argv[1]).resolve()
out.mkdir(parents=True, exist_ok=False)
public = out / "game/public"
public.mkdir(parents=True)
shutil.copytree(repo / "engine", out / "engine", ignore=shutil.ignore_patterns("__pycache__"))
shutil.copytree(repo / "game/public/surfaces", public / "surfaces")
shutil.copyfile(repo / "game/public/cat.bin", public / "cat.bin")
shutil.copyfile(repo / "game/cats.html", public / "cats.html")
shutil.copyfile(repo / "LICENSE", out / "LICENSE")
shutil.copyfile(repo / "docs/FIRST-LIGHT.md", out / "README.md")
shutil.copytree(repo / "docs/first-light", out / "first-light")
(out / "tools/cat").mkdir(parents=True)
for name in ("rest.mjs", "sculpt.py"):
    shutil.copyfile(repo / "tools/cat" / name, out / "tools/cat" / name)

# Copy the viewer's actual module graph, without story films, audio or a second game.
def module(path):
    dest = public / path.relative_to(repo / "game")
    if dest.exists():
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(path, dest)
    for dep in re.findall(r"""from\s+['"](\.[^'"]+\.js)['"]""", path.read_text(encoding="utf-8")):
        module((path.parent / dep).resolve())


module(repo / "game/src/first-light.js")
subprocess.run([sys.executable, str(out / "engine/extract.py")], check=True)
(out / "launch.py").write_text('''from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

files = partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).resolve().parent / "game/public"))
with ThreadingHTTPServer(("127.0.0.1", 0), files) as server:
    url = "http://127.0.0.1:%d/cats.html" % server.server_port
    print(url, "Keep this window open. Ctrl+C stops the server.")
    webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
''', encoding="utf-8")
(out / "Open-First-Light.cmd").write_text('@echo off\ncd /d "%~dp0"\npython launch.py\nif errorlevel 1 pause\n')
print(out)
