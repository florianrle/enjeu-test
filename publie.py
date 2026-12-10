# publie.py : à lancer après chaque changement dans docs/. Écrit le numéro de version (empreinte du code) dans index.html et sw.js.
import hashlib, os, re
S = os.path.join(os.path.dirname(os.path.abspath(__file__)), "docs")
def lis(f): return open(os.path.join(S, f), encoding="utf-8").read()
def ecris(f, t): open(os.path.join(S, f), "w", encoding="utf-8", newline="\n").write(t)
h = hashlib.sha1()
for f in ("moteur.js", "outils.js", "fil.js", "app.js", "style.css", "logo.svg", "manifest.webmanifest"): h.update(lis(f).encode())
for f in ("icone-180.png", "icone-512.png"): h.update(open(os.path.join(S, f), "rb").read())
h.update(re.sub(r"v=\w+", "", lis("index.html")).encode()); h.update(re.sub(r"VERSION = '\w+'", "", lis("sw.js")).encode())
v = h.hexdigest()[:10]
ecris("index.html", re.sub(r"\?v=\w+", "?v=" + v, lis("index.html")))
ecris("sw.js", re.sub(r"VERSION = '\w+'", f"VERSION = '{v}'", lis("sw.js")))
print("version", v)
