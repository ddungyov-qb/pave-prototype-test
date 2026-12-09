#!/usr/bin/env python3
"""Puts the hosting additions onto the Process map builds (Ginny and Jerome), 8 Dec.

    python3 apply.py ginny.html jerome.html

Changes each file in place. Safe to run again on the same file: it takes out what it added last time and puts it back,
so the result is the same byte for byte. Needs step-nav.js and hosting-overlay.js next to it.

What it adds:
  in <head>   the noindex meta and the Clarity snippet (unchanged, off on localhost unless ?clarity)
  at the end  the names setting, step-nav.js and hosting-overlay.js, after the build's own scripts
"""
import pathlib
import sys

# ---------------------------------------------------------------------------------------------------------------
# THE NAMES DECISION (see the top of CLAUDE.md). Set it to "keep" or "drop" before the first run.
#   "keep": the brief shows the name (Ginny, Jerome), as the home and the emails already do.
#   "drop": no name anywhere: the brief shows the role, the home asks "What are we building next?" and the emails
#           sign off "Thanks". Going from "drop" back to "keep" needs a fresh build: the names are taken out of the file.
NAMES = "drop"  # decided 8 Dec: drop
# ---------------------------------------------------------------------------------------------------------------

HERE = pathlib.Path(__file__).resolve().parent
HEAD_OPEN, HEAD_CLOSE = "<!-- pave-hosting:head -->", "<!-- /pave-hosting:head -->"
BODY_OPEN, BODY_CLOSE = "<!-- pave-hosting:body -->", "<!-- /pave-hosting:body -->"
DROPPED = "<!-- pave-hosting:names-dropped -->"

CLARITY = '<script>/* Microsoft Clarity for the moderated tests (same project as the app, src/core/track.ts): off on localhost unless ?clarity; the tester code comes from ?tester= or the app\'s tab. */(function(){var q=new URLSearchParams(location.search);if(/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname)&&!q.has(\'clarity\'))return;(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","zpunf8h5su");var who=q.get(\'tester\');try{if(who)sessionStorage.setItem(\'pave-tester\',who);else who=sessionStorage.getItem(\'pave-tester\');}catch(e){}if(who){clarity(\'identify\',who,undefined,undefined,who);clarity(\'set\',\'tester\',who);}clarity(\'set\',\'task\',/ginny/.test(location.pathname)?\'process-map-ginny\':\'process-map-jerome\');})();</script>'

# what "drop" takes out of the build, per name: the home's title, the To line and the sign-off on every email
DROP = [
    ("What are we building next, ${utEsc(s.first)}?", "What are we building next?"),
    ("'You, Ginny'", "'You'"), ("'You, Jerome'", "'You'"),
    ("Thanks, Ginny", "Thanks"), ("Thanks, Jerome", "Thanks"),
]


def strip(html, a, b):
    i = html.find(a)
    if i < 0:
        return html
    j = html.index(b, i) + len(b)
    return html[:i] + html[j:]


def script(text, name):
    if "</script" in text.lower():
        sys.exit(f"{name} contains </script, which would end the inline script early")
    return f"<script>/* {name} */\n{text}</script>"


def apply(path):
    html = path.read_text(encoding="utf-8")
    html = strip(html, HEAD_OPEN, HEAD_CLOSE)
    html = strip(html, BODY_OPEN, BODY_CLOSE)
    if html.count("<head>") != 1 or html.count("</body>") != 1:
        sys.exit(f"{path.name}: expected one <head> and one </body>; is this a Process map build?")
    if "function writeUrl()" not in html or "function playsItself(" not in html:
        sys.exit(f"{path.name}: this build is older than 8 Dec (no writeUrl hook). Ask Alex for the current build.")
    if NAMES == "drop" and DROPPED not in html:
        hits = 0
        for a, b in DROP:
            hits += html.count(a)
            html = html.replace(a, b)
        if hits == 0:
            sys.exit(f"{path.name}: found none of the names to drop; the build may have changed, check DROP in apply.py")
        html = html.replace("<head>", "<head>" + DROPPED, 1)
    if NAMES == "keep" and DROPPED in html:
        sys.exit(f"{path.name}: the names were dropped from this file earlier. Start again from the build Alex sent.")
    head = HEAD_OPEN + '<meta name="robots" content="noindex, nofollow">' + CLARITY + HEAD_CLOSE
    body = (BODY_OPEN
            + f'<script>window.PN_NAMES = "{NAMES}";</script>'
            + script((HERE / "step-nav.js").read_text(encoding="utf-8"), "step-nav.js")
            + script((HERE / "hosting-overlay.js").read_text(encoding="utf-8"), "hosting-overlay.js")
            + BODY_CLOSE)
    i = html.index("<head>") + len("<head>")
    if html.startswith(DROPPED, i):
        i += len(DROPPED)
    html = html[:i] + head + html[i:]
    html = html.replace("</body>", body + "</body>", 1)
    path.write_text(html, encoding="utf-8")
    print(f"{path.name}: done, names {NAMES}, {len(html) // 1024} KB")


if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1].startswith("--names="):
        NAMES = sys.argv.pop(1).split("=", 1)[1]
    if NAMES not in ("keep", "drop"):
        sys.exit('Set NAMES at the top of apply.py to "keep" or "drop" first (the names decision in CLAUDE.md).')
    files = [pathlib.Path(p) for p in sys.argv[1:]]
    if not files:
        sys.exit(__doc__)
    for f in files:
        apply(f)
