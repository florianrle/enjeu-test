# verif_test.py : contrôle la copie de test d'Enjeu. À lancer sur la tour (Playwright + Edge).
#   python verif_test.py               -> sert docs/ en local, dans un sous-dossier comme sur GitHub Pages
#   python verif_test.py https://...   -> contrôle l'adresse en ligne
# Finit par TOUT BON ou par la liste des soucis. Captures dans verif/.
import functools, os, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from PIL import Image
from playwright.sync_api import sync_playwright

ICI = os.path.dirname(os.path.abspath(__file__))
V = os.path.join(ICI, "verif"); os.makedirs(V, exist_ok=True)
url = sys.argv[1] if len(sys.argv) > 1 else None
if not url:
    class H(SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = ThreadingHTTPServer(("127.0.0.1", 8497), functools.partial(H, directory=ICI))
    threading.Thread(target=s.serve_forever, daemon=True).start(); url = "http://127.0.0.1:8497/docs/"

INTERDITS = ("Une question sur ce sujet", "Une autre question", "Un autre sujet", "Mes questions", "demander juste en dessous")
soucis, demandes = [], []

def planche(l, nom, h=700):
    im = [Image.open(x) for x in l]; im = [i.resize((int(i.width * h / i.height), h)) for i in im]
    o = Image.new("RGB", (sum(i.width + 10 for i in im), h), "#555"); x = 0
    for i in im: o.paste(i, (x, 0)); x += i.width + 10
    o.save(os.path.join(V, nom))

with sync_playwright() as pw:
    nav = pw.chromium.launch(channel="msedge", args=["--disable-gpu"])
    for W, HT in ((390, 844), (375, 667)):
        ctx = nav.new_context(viewport={"width": W, "height": HT}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="fr-FR")
        p = ctx.new_page(); ecoute = [True]; f = []
        p.on("pageerror", lambda e: soucis.append(f"{HT} erreur : {e}"))
        p.on("console", lambda m: ecoute[0] and m.type == "error" and soucis.append(f"{HT} console : {m.text}"))
        p.on("request", lambda r: demandes.append(r.url))
        p.on("response", lambda r: r.status >= 400 and soucis.append(f"{HT} {r.status} {r.url}"))
        texte = lambda: p.evaluate("document.body.innerText")
        def sans_ia(ou):
            t = texte()
            for x in INTERDITS:
                if x in t: soucis.append(f"{HT} {ou} : « {x} » est encore là")
        def cap(n):
            x = os.path.join(V, f"{HT}-{n}.png"); p.wait_for_timeout(1200); p.screenshot(path=x); f.append(x)
        def attendu(cond, quoi):
            if not cond: soucis.append(f"{HT} {quoi}")

        p.goto(url); p.wait_for_timeout(2500)
        attendu("Version d'essai" in texte(), "accueil : pas de mention « Version d'essai »"); cap("accueil")
        p.click(".accueil .btn"); p.wait_for_timeout(600)
        attendu(p.evaluate("Object.keys(C.sujets).length") == 40, "il n'y a pas 40 sujets")
        sans_ia("sujets"); cap("sujets")
        p.fill("input[type=search]", "zzzz"); p.wait_for_timeout(400); sans_ia("recherche vide"); p.fill("input[type=search]", ""); p.wait_for_timeout(300)

        p.evaluate("ouvreSujet('ormuz', { c: 0, i: 0 })"); cap("carte")
        for i in range(7):   # lit les 6 cartes, puis la fin du chapitre
            p.evaluate("i => document.querySelector('.lecteur')._va(0, i)", i); p.wait_for_timeout(250)
        sans_ia("fin de chapitre"); cap("fin-chapitre")
        p.click(".l-nom"); p.wait_for_timeout(500); sans_ia("menu des chapitres"); cap("menu"); p.keyboard.press("Escape"); p.wait_for_timeout(400)
        p.evaluate("document.querySelector('.lecteur')._va('fin', 2)"); p.wait_for_timeout(400); sans_ia("fin du sujet")
        attendu("intelligence artificielle" in texte(), "fin du sujet : la mention IA manque"); cap("fin-sujet")

        p.evaluate("document.querySelector('.lecteur').ferme()"); p.wait_for_timeout(600); p.click("#dock [data-v=moi]"); p.wait_for_timeout(500)
        t = texte(); attendu("Jours avec au moins une carte lue : 1 (depuis le" in t, "Moi : le compteur de jours ne dit pas 1")
        attendu("rien n'est envoyé" in t, "Moi : la phrase « rien n'est envoyé » manque"); cap("moi")
        p.click("[data-a=credits]"); p.wait_for_timeout(500); attendu("GitHub Pages" in texte(), "Crédits : l'hébergeur n'est pas cité"); cap("credits")

        # hors ligne : l'appli se rouvre, les 40 sujets et la progression sont là
        p.evaluate("navigator.serviceWorker.ready.then(() => 1)"); p.wait_for_timeout(4000)
        ecoute[0] = False; ctx.set_offline(True); p.reload(); p.wait_for_timeout(2500)
        attendu(p.evaluate("Object.keys(C.sujets).length") == 40, "hors ligne : les sujets ne sont plus là")
        attendu(p.evaluate("Object.keys(S.lu).length") == 6, "hors ligne : la progression (6 cartes lues) est perdue"); cap("hors-ligne")
        planche(f, f"planche-{HT}.png"); ctx.close()
    nav.close()

api = sorted({u for u in demandes if "/api/" in u})
if api: soucis.append("appels au serveur encore présents : " + ", ".join(api))
print("\n".join(soucis) if soucis else "TOUT BON", "·", url)
sys.exit(1 if soucis else 0)
