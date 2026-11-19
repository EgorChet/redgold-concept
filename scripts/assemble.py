"""Assemble the GitHub Pages site: portal + old version + Astro build (new version)."""
import os, re, shutil, sys

repo_base = sys.argv[1].rstrip("/")  # e.g. /redgold-concept  (or "" for a user site)
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, "_site")
shutil.rmtree(out, ignore_errors=True)
os.makedirs(out)
shutil.copytree(os.path.join(root, "dist"), os.path.join(out, "new"))
shutil.copytree(os.path.join(root, "static", "old"), os.path.join(out, "old"))
shutil.copytree(os.path.join(root, "static", "img"), os.path.join(out, "img"))
shutil.copy(os.path.join(root, "static", "index.html"), os.path.join(out, "index.html"))

BACK = ('<a href="%s/" style="position:fixed;left:14px;bottom:14px;z-index:2147483000;'
        'font:12px/1 Helvetica,Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#d9b673;'
        'background:rgba(22,22,22,.82);border:1px solid rgba(217,182,115,.7);padding:9px 14px;'
        'text-decoration:none;backdrop-filter:blur(4px)">&larr; Выбор версии</a>') % (repo_base or "")
NOINDEX = '<meta name="robots" content="noindex,nofollow">'
NOTE = ('<div style="position:fixed;left:0;right:0;bottom:10px;text-align:center;font:11px Helvetica,Arial,sans-serif;'
        'color:rgba(240,233,220,.45);pointer-events:none;z-index:5">Неофициальный концепт-проект. Не является сайтом правообладателя.</div>')

n = 0
for dp, _, fs in os.walk(out):
    for f in fs:
        if not f.endswith(".html"):
            continue
        fp = os.path.join(dp, f)
        t = open(fp, encoding="utf-8", errors="ignore").read()
        rel = os.path.relpath(fp, out)
        if "<head>" in t and NOINDEX not in t:
            t = t.replace("<head>", "<head>" + NOINDEX, 1)
        elif "<head" in t:
            t = re.sub(r"(<head[^>]*>)", r"\1" + NOINDEX, t, count=1)
        if rel == "index.html":
            t = t.replace("</body>", NOTE + "</body>", 1)
        else:
            t = t.replace("</body>", BACK + "</body>", 1)
        open(fp, "w", encoding="utf-8").write(t)
        n += 1
open(os.path.join(out, "robots.txt"), "w").write("User-agent: *\nDisallow: /\n")
open(os.path.join(out, ".nojekyll"), "w").write("")
print("assembled", n, "html files; base =", repo_base or "/")
