#!/usr/bin/env python3
"""0.9.1: one command for a new version number.

    python3 scripts/bump_version.py 0.9.2          # bump everything, add empty change notes to fill in
    python3 scripts/bump_version.py --check        # before a build: notes filled in, Italian in step, no personal data

What it does on a bump:
  * refuses a version that isn't under 1.0 or isn't newer than the current one;
  * changes the version in web/app.js, web/books/core.js, java/.../Bridge.java (twice) and web/test_saga.js, all or nothing;
  * adds an entry to CHANGES (web/app.js) and to web/changes-it.js with a TODO line to replace;
  * runs scripts/gen_it.py and the checks below.
--check fails on a TODO left in the notes, a different number of English and Italian notes for the version,
or a personal identifier (private/leak_patterns.txt, case-insensitive) in the app's own files in web/
(not the *-mine.js data files or the tests: build.sh and export_public.py deal with those).
"""
import os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
SPOTS = [  # file, pattern with one group around the version
    ("web/app.js", r'const VERSION = "(\d+\.\d+(?:\.\d+)*)";'),
    ("web/books/core.js", r'"User-Agent": "Saga/(\d+\.\d+(?:\.\d+)*) \(\+'),
    ("java/com/banta/canonsync/Bridge.java", r'UA = "Saga/(\d+\.\d+(?:\.\d+)*) \(Android\)"'),
    ("java/com/banta/canonsync/Bridge.java", r'return "(\d+\.\d+(?:\.\d+)*)";\s*\n\s*}\s*\n'),
    ("web/test_saga.js", r'wn\.seen === "(\d+\.\d+(?:\.\d+)*)"'),
]
TODO = "TODO: what changed"


def vt(v):
    return tuple(int(x) for x in v.split("."))


def read(f):
    with open(P(f), encoding="utf-8") as h:
        return h.read()


def current():
    return re.search(SPOTS[0][1], read(SPOTS[0][0])).group(1)


def notes_en(v):
    s = read("web/app.js")
    m = re.search(r'\["' + re.escape(v) + r'", \[(.*?)\]\],?\n', s, re.S)
    return re.findall(r'"((?:[^"\\]|\\.)*)"', m.group(1)) if m else None


def notes_it(v):
    s = read("web/changes-it.js")
    m = re.search(r'"' + re.escape(v) + r'": \[(.*?)\],?\n', s, re.S)
    return re.findall(r'"((?:[^"\\]|\\.)*)"', m.group(1)) if m else None


def leaks():
    pf = P("private", "leak_patterns.txt")
    if not os.path.exists(pf):
        return ["private/leak_patterns.txt is missing: the personal-data check can't run"]
    pats = [p for p in re.split(r"[|\n]", read("private/leak_patterns.txt")) if p.strip()]
    rx = re.compile("|".join(pats), re.I)
    hits = []
    for d, _, fs in os.walk(P("web")):
        if "node_modules" in d or os.sep + "data" in d:
            continue
        for f in fs:
            # your own-edition data files and the tests (which name what must stay out) are checked by build.sh and export_public.py
            if f.endswith("-mine.js") or f.startswith("test_"):
                continue
            if f.endswith((".js", ".html", ".css", ".json", ".txt")):
                fp = os.path.join(d, f)
                try:
                    t = open(fp, encoding="utf-8", errors="ignore").read()
                except OSError:
                    continue
                if rx.search(t):
                    hits.append(os.path.relpath(fp, ROOT))
    return hits


def check(v=None):
    v = v or current()
    bad = []
    en, it = notes_en(v), notes_it(v)
    if en is None:
        bad.append(f"no CHANGES entry for {v} in web/app.js")
    if it is None:
        bad.append(f"no entry for {v} in web/changes-it.js")
    if en and any(TODO in n for n in en) or it and any(TODO in n for n in it):
        bad.append(f"the notes for {v} still have a TODO")
    if en is not None and it is not None and len(en) != len(it):
        bad.append(f"{v}: {len(en)} English notes, {len(it)} Italian")
    for f, rx in SPOTS:
        m = re.search(rx, read(f))
        if not m or m.group(1) != v:
            bad.append(f"{f} isn't at {v}")
    for h in leaks():
        bad.append(f"personal data in {h}" if not h.startswith("private/") else h)
    return bad


def bump(new):
    old = current()
    if not re.fullmatch(r"\d+\.\d+(\.\d+)*", new):
        sys.exit(f"Not a version number: {new}")
    if vt(new) >= (1,):
        sys.exit("Versions stay under 1.0")
    if vt(new) <= vt(old):
        sys.exit(f"{new} isn't newer than {old}")
    texts = {}
    for f, rx in SPOTS:
        s = texts.get(f) or read(f)
        m = re.search(rx, s)
        if not m or m.group(1) != old:
            sys.exit(f"{f}: can't find version {old} (pattern {rx}); nothing changed")
        texts[f] = s[:m.start(1)] + new + s[m.end(1):]
    a = texts["web/app.js"]
    if notes_en(new) is None:
        a = a.replace("  const CHANGES = [\n", f'  const CHANGES = [\n    ["{new}", ["{TODO}"]],\n', 1)
    texts["web/app.js"] = a
    it = read("web/changes-it.js")
    if notes_it(new) is None:
        it = it.replace("  window.SAGA_CHANGES_IT = {\n", f'  window.SAGA_CHANGES_IT = {{\n    "{new}": ["{TODO}"],\n', 1)
    texts["web/changes-it.js"] = it
    for f, s in texts.items():
        with open(P(f), "w", encoding="utf-8") as h:
            h.write(s)
    print(f"{old} → {new}: " + ", ".join(sorted(set(texts))))
    subprocess.run([sys.executable, P("scripts", "gen_it.py")], cwd=ROOT, check=False)
    left = [b for b in check(new) if "TODO" not in b and "English notes" not in b]
    for b in left:
        print("  !", b)
    print(f"Now write the notes for {new} in web/app.js (CHANGES) and web/changes-it.js, then run --check.")


if __name__ == "__main__":
    if len(sys.argv) == 2 and sys.argv[1] == "--check":
        b = check()
        print("\n".join(b) if b else f"{current()}: ready to build")
        sys.exit(1 if b else 0)
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    bump(sys.argv[1])
