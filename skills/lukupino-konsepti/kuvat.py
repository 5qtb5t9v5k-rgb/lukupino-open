#!/usr/bin/env python3
"""X-julkaisun kuvat lukupinoon Konseptit-osiota varten (7.12.2026).

Käyttö (rutiinit ja skillit: vain tunnus, ei osoitteita komentoriville):
  python3 skills/lukupino-konsepti/kuvat.py --id <id>

Hakee tallennuksen (GET /api/bookmark/<id>), lukee X-julkaisun numeron sen
osoitteesta, hakee julkaisun kuvat X:n julkisesta syndication-rajapinnasta
(skills/lukupino-rikasta/LAHTEET.md, Pelastusreitit) ja liittää ne
tallennukseen (POST /api/bookmark/<id>/files). Lainatun julkaisun kuvat tulevat
mukaan, koska infograafi on usein siellä. Videosta otetaan vain esikatselukuva,
ja vain jos valokuvia ei ole: se on konseptikortin kansi.

Miksi: omistajan X-tallennuksissa sisältö on usein infograafissa tai
korttisarjassa. Rikastus luki kuvat mutta tallensi vain tekstin, joten kuvat
olivat tallessa vain X:ssä (todettu 7.12.2026: 60 X-tallennusta kuukaudessa,
kuvia talteen 0). Nyt ne näkyvät kortilla ja konseptisivulla, eivätkä katoa,
vaikka julkaisu poistetaan.

Tiedostonimet ovat x-<julkaisu>-<n>.<pääte>, joten ajon voi toistaa:
jo liitettyjä ei ladata uudelleen, ja palvelin ohittaa saman nimisen.
Kuvat haetaan vain osoitteesta pbs.twimg.com.

Tulostaa JSON-yhteenvedon: {"id", "julkaisu", "kuvia", "lisatty", "huom"}.
Paluukoodit: 0 ok (myös kun kuvia ei ole) · 1 virhe · 2 osoite ei ole X-julkaisu.
"""
import argparse, json, os, re, sys, urllib.error, urllib.parse, urllib.request, uuid

LUKUPINO = os.environ.get("LUKUPINO_URL", "").rstrip("/")
TOKEN = os.environ.get("LUKUPINO_CAPTURE_TOKEN", "")
UA_LUKUPINO = "lukupino-agent/1.0"  # ilman tätä Cloudflare vastaa 1010
UA_SELAIN = "Mozilla/5.0"
MAX_KUVIA = 20  # sama raja kuin palvelimella (MAX_LIITTEET)
MAX_TAVUT = 8 * 1024 * 1024  # isompi alkuperäinen → X:n "large"-koko (≤ 2048 px)
X_ISANNAT = {"x.com", "www.x.com", "twitter.com", "www.twitter.com", "mobile.twitter.com", "mobile.x.com"}


def lukupino(polku, data=None, headers=None):
    h = {"Authorization": "Bearer " + TOKEN, "User-Agent": UA_LUKUPINO}
    h.update(headers or {})
    req = urllib.request.Request(LUKUPINO + polku, data=data, headers=h, method="POST" if data is not None else "GET")
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read().decode("utf-8"))


def hae(url, ua=UA_SELAIN):
    req = urllib.request.Request(url, headers={"User-Agent": ua})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read(), r.headers.get("Content-Type", "")


def julkaisun_numero(url):
    u = urllib.parse.urlparse(url)
    if u.hostname not in X_ISANNAT:
        return None
    m = re.search(r"/status(?:es)?/(\d{5,25})", u.path)
    return m.group(1) if m else None


def kuvaosoitteet(t):
    """Valokuvat ja lainatun julkaisun valokuvat; videosta esikatselu erikseen."""
    kuvat, kannet = [], []
    for osa in (t, t.get("quoted_tweet") or {}):
        for m in osa.get("mediaDetails") or []:
            u = m.get("media_url_https") or ""
            if urllib.parse.urlparse(u).hostname != "pbs.twimg.com":
                continue
            (kuvat if m.get("type") == "photo" else kannet).append(u)
    nahty, tulos = set(), []
    for u in kuvat or kannet[:1]:
        if u not in nahty:
            nahty.add(u)
            tulos.append(u)
    return tulos[:MAX_KUVIA]


def lataa(u):
    pohja = u.split("?")[0]
    data, tyyppi = hae(pohja + "?name=orig")
    if len(data) > MAX_TAVUT:
        data, tyyppi = hae(pohja + "?name=large")
    return data, tyyppi


def multipart(osat):
    raja = "lukupino" + uuid.uuid4().hex
    rivit = []
    for nimi, data, tyyppi in osat:
        rivit.append(f'--{raja}\r\nContent-Disposition: form-data; name="name"\r\n\r\n{nimi}\r\n'.encode())
        rivit.append(f'--{raja}\r\nContent-Disposition: form-data; name="file"; filename="{nimi}"\r\nContent-Type: {tyyppi}\r\n\r\n'.encode() + data + b"\r\n")
    rivit.append(f"--{raja}--\r\n".encode())
    return b"".join(rivit), f"multipart/form-data; boundary={raja}"


def main():
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    p.add_argument("--id", required=True, dest="kid", help="lukupinon tallennuksen tunnus")
    a = p.parse_args()
    if not re.fullmatch(r"[A-Za-z0-9]{6,40}", a.kid):
        sys.exit("Tunnus on 6–40 kirjainta tai numeroa")
    if not (LUKUPINO and TOKEN):
        sys.exit("LUKUPINO_URL tai LUKUPINO_CAPTURE_TOKEN puuttuu ympäristöstä (ks. docs/INFRA.md)")

    b = lukupino(f"/api/bookmark/{a.kid}")["bookmark"]
    numero = julkaisun_numero(b.get("url") or "")
    if not numero:
        print(json.dumps({"id": a.kid, "kuvia": 0, "huom": "ei X-julkaisun osoite"}, ensure_ascii=False))
        sys.exit(2)

    try:
        raaka, _ = hae(f"https://cdn.syndication.twimg.com/tweet-result?id={numero}&token=a")
        t = json.loads(raaka.decode("utf-8") or "{}")
    except (urllib.error.HTTPError, json.JSONDecodeError) as e:
        print(json.dumps({"id": a.kid, "julkaisu": numero, "kuvia": 0, "huom": f"syndication ei vastannut: {e}"}, ensure_ascii=False))
        return
    if not t or t.get("__typename") == "TweetTombstone":
        print(json.dumps({"id": a.kid, "julkaisu": numero, "kuvia": 0, "huom": "julkaisu poistettu tai suojattu"}, ensure_ascii=False))
        return

    olemassa = {f.get("name") for f in b.get("files") or []}
    osat = []
    for n, u in enumerate(kuvaosoitteet(t), 1):
        paate = (os.path.splitext(urllib.parse.urlparse(u).path)[1] or ".jpg").lower()
        nimi = f"x-{numero}-{n}{paate}"
        if nimi in olemassa:
            continue
        data, tyyppi = lataa(u)
        if not tyyppi.startswith("image/"):
            tyyppi = "image/png" if paate == ".png" else "image/jpeg"
        osat.append((nimi, data, tyyppi))

    if not osat:
        print(json.dumps({"id": a.kid, "julkaisu": numero, "kuvia": len(olemassa), "lisatty": 0, "huom": "ei uusia kuvia"}, ensure_ascii=False))
        return
    runko, tyyppi = multipart(osat)
    try:
        v = lukupino(f"/api/bookmark/{a.kid}/files", data=runko, headers={"Content-Type": tyyppi})
    except urllib.error.HTTPError as e:
        print(json.dumps({"id": a.kid, "julkaisu": numero, "virhe": e.read().decode("utf-8", "replace")[:300]}, ensure_ascii=False))
        sys.exit(1)
    print(json.dumps({"id": a.kid, "julkaisu": numero, "kuvia": v.get("files"), "lisatty": v.get("lisatty"), "huom": v.get("message")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
