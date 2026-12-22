"""Set the public, no-password video URL on the submission title page and build.

Usage (from anywhere):
    python submission/set_video_url.py https://example.com/your-video
    python submission/set_video_url.py https://example.com/your-video --no-build

What it does:
  1. Checks that the URL starts with https:// and has no spaces.
  2. Replaces the title-page [VERIFY - insert the public, no-password video URL ...]
     placeholder (or a previously set .vlink link) with that URL.
  3. Runs `python submission/build_submission.py --final`, which exits 0 only if
     there are no placeholders, no draft note, and all 25 mechanical checks pass.

What it does NOT do: confirm the video is at most 4 minutes and 300 MB, or that
it plays without a login. Open the link in a private window and on a second
computer before submitting.
"""
import html
import os
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlsplit

SUB = Path(__file__).resolve().parent
SRC = SUB / "solus_submission.html"
BUILDER = SUB / "build_submission.py"

PLACEHOLDER_RE = re.compile(
    r'<p><span class="verify">\[VERIFY\s*\u2014\s*insert the public, no-password video URL here before submission\]</span></p>'
)
LINK_RE = re.compile(r'<p><a class="vlink" href="[^"]+">[^<]+</a></p>')


def main(argv):
    args = [a for a in argv if a != "--no-build"]
    do_build = "--no-build" not in argv
    if len(args) != 1 or args[0] in ("-h", "--help"):
        print(__doc__)
        return 2
    url = args[0].strip()
    parts = urlsplit(url)
    if parts.scheme != "https" or not parts.netloc or re.search(r'[\s<>"\']', url):
        print("ERROR: give one https:// URL with no spaces, e.g. https://youtu.be/XXXXXXXXXXX")
        return 2

    s = SRC.read_text(encoding="utf-8")
    esc = html.escape(url, quote=True)
    link_html = f'<p><a class="vlink" href="{esc}">{esc}</a></p>'

    if PLACEHOLDER_RE.search(s):
        s, n = PLACEHOLDER_RE.subn(lambda _m: link_html, s, count=1)
        action = f"placeholder replaced (1/1)"
    elif LINK_RE.search(s):
        s, n = LINK_RE.subn(lambda _m: link_html, s, count=1)
        action = "previous video link updated (1/1)"
    else:
        print("ERROR: could not find the video placeholder or a .vlink line in the title page.")
        return 2
    if n != 1 or "insert the public, no-password video URL" in s:
        print("ERROR: replacement was not unique/clean; HTML not written.")
        return 2

    SRC.write_text(s, encoding="utf-8")
    print(f"Title page {action}: {url}")

    if not do_build:
        print("Next: python submission/build_submission.py --final")
        return 0

    env = dict(os.environ, PYTHONIOENCODING="utf-8")
    proc = subprocess.run([sys.executable, str(BUILDER), "--final"], cwd=str(SUB.parent), env=env)
    if proc.returncode == 0:
        print("FINAL BUILD OK. Now open the URL in a private window and on a second computer,")
        print("confirm it plays without login, and check duration <= 4 min and size <= 300 MB.")
    else:
        print("Build did not finish as final (see output above).")
    return proc.returncode


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
