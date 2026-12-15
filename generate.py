import os
import re
import time
import html
import unicodedata
import urllib.parse
import xml.etree.ElementTree as ET
from datetime import datetime
from curl_cffi import requests

from mapovanie import MAPA, PREPISY

os.makedirs("public", exist_ok=True)

CHID = "pHNF5Pnw"

# Každý obchod môže mať viac adries feedu. Skúšajú sa po poradí, kým jedna nefunguje.
FEEDS = [
    {"obchod": "Coffeein.sk", "urls": ["https://coffeein.sk/gm-products.xml"]},
    {"obchod": "MilenialCafe.sk", "urls": [
        "https://www.milenialcafe.sk/heureka/export/products.xml",
        "https://www.milenialcafe.sk/google/export/products.xml",
    ]},
    {"obchod": "Klarstein.sk", "urls": [
        "https://bbg-sk-edge.northeurope.cloudapp.azure.com/feeds/data/google/xml_google_klarstein_sk_SK.xml",
        "https://feeds.mergado.com/klarstein-sk-sk-klarstein-dognet-1cf9ab7c340088de294a3ccf180f2b4f.xml",
    ]},
    {"obchod": "4Home.sk", "urls": ["https://www.4home.sk/export/google-products.xml"]},
    {"obchod": "Tchibo.sk", "urls": ["https://transport.productsup.io/874b47b9e243ab3f3895/channel/656354/dognet_general_gcm.xml"]},
]

POPISY = {
    "kavovary": "Kávovar",
    "kava": "Výberová káva",
    "prislusenstvo": "Príslušenstvo",
    "rucna": "Ručná príprava",
}
PODTYPY = {
    "automaticky": "Automatický kávovar",
    "pakovy": "Pákový kávovar",
    "kapsulovy": "Kapsulový kávovar",
    "prekvapkavany": "Prekvapkávací kávovar",
    "ine": "Kávovar",
}
IKONY = {"kavovary": "☕", "kava": "🫘", "prislusenstvo": "🛠️", "rucna": "🫖"}


def parse_price(val):
    if not val:
        return 0.0
    clean = re.sub(r"[^\d,\.]", "", str(val)).replace(",", ".")
    try:
        return float(clean)
    except ValueError:
        return 0.0


def make_aff_link(product_url):
    if "go.dognet.com" in product_url:
        return product_url
    encoded = urllib.parse.quote(product_url, safe="")
    return f"https://go.dognet.com/?chid={CHID}&url={encoded}"


def norm_path(p):
    return re.sub(r"\s*>\s*", " > ", (p or "").strip()).lower()


def najdi_mapovanie(obchod, cesta):
    """Vráti (záložka, typ) podľa najdlhšieho zhodujúceho sa pravidla, alebo None."""
    c = norm_path(cesta)
    najlepsie = None
    for pref, kat, pod in MAPA.get(obchod, []):
        if pref == "*":
            dlzka = 0
        else:
            p = norm_path(pref)
            if not (c == p or c.startswith(p + " > ")):
                continue
            dlzka = len(p)
        if najlepsie is None or dlzka > najlepsie[0]:
            najlepsie = (dlzka, kat, pod)
    return (najlepsie[1], najlepsie[2]) if najlepsie else None


def najdi_prepis(obchod, nazov):
    for o, rezim, text, kat, pod in PREPISY:
        if o not in ("*", obchod):
            continue
        if (rezim == "presne" and nazov == text) or (rezim == "zaciatok" and nazov.startswith(text)):
            return True, kat, pod
    return False, None, None


def typ_kavovaru_z_nazvu(cesta, nazov):
    text = (cesta + " " + nazov).lower()
    if any(k in text for k in ["kapsul", "cafissimo", "nespresso", "dolce gusto", "tassimo"]):
        return "kapsulovy"
    if any(k in text for k in ["automatick", "plnoautomat"]):
        return "automaticky"
    if any(k in text for k in ["pákov", "pakov", "portafilt"]) or re.search(r"\b(1[5-9]|2\d)\s?bar", text):
        return "pakovy"
    if any(k in text for k in ["prekvapká", "prekvapka", "filtrov"]):
        return "prekvapkavany"
    return "ine"


def zaradit(obchod, cesta, nazov):
    """Vráti (záložka, typ) alebo (None, None) ak sa produkt nemá zobraziť."""
    ma_prepis, kat, pod = najdi_prepis(obchod, nazov)
    if ma_prepis:
        mapovanie = (kat, pod) if kat else None
    else:
        mapovanie = najdi_mapovanie(obchod, cesta)
    if not mapovanie or not mapovanie[0]:
        return None, None
    kat, pod = mapovanie
    if kat == "kavovary":
        if pod in (None, "auto"):
            pod = typ_kavovaru_z_nazvu(cesta, nazov)
        return kat, pod
    return kat, kat


def kluc_znacky(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode("ascii").lower()
    return re.sub(r"[^a-z0-9]", "", s)


def clean_xml(text):
    text = re.sub(r"&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)", "&amp;", text)
    text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", text)
    return text


def get_child_text(item, names):
    names_lower = {n.lower() for n in names}
    for el in item.iter():
        tag = el.tag.split("}")[-1].lower()
        if tag in names_lower and el.text and el.text.strip():
            return el.text.strip()
    return ""


def stiahni_feed(feed):
    """Skúša adresy feedu po poradí, každú až 3x. Vráti koreň XML alebo None."""
    for url in feed["urls"]:
        for pokus in range(1, 4):
            try:
                resp = requests.get(url, impersonate="chrome", timeout=90)
                resp.raise_for_status()
                raw = clean_xml(resp.content.decode("utf-8", errors="replace"))
                return ET.fromstring(raw)
            except Exception as e:
                print(f"Chyba pri {feed['obchod']} ({url}), pokus {pokus}: {e}")
                time.sleep(3 * pokus)
    return None


produkty = []
statistika = {}  # (obchod, kategória z feedu) -> údaje do kategorie.txt
zlyhane_feedy = []

for feed in FEEDS:
    print(f"Stahujem {feed['obchod']}...")
    root = stiahni_feed(feed)
    if root is None:
        zlyhane_feedy.append(feed["obchod"])
        continue

    items = [el for el in root.iter() if el.tag.split("}")[-1].lower() in ("shopitem", "item")]
    print(f"Najdenych poloziek vo feede {feed['obchod']}: {len(items)}")
    count_added = 0

    for item in items:
        avail = get_child_text(item, ["availability"]).lower()
        if "out" in avail:
            continue

        nazov = get_child_text(item, ["productname", "product", "title"])
        url = get_child_text(item, ["url", "link"])
        img = get_child_text(item, ["imgurl", "image_link"])
        znacka = get_child_text(item, ["brand", "manufacturer"])
        kat_cesta = (get_child_text(item, ["product_type"])
                     or get_child_text(item, ["categorytext"])
                     or get_child_text(item, ["google_product_category"]))

        sale_p = parse_price(get_child_text(item, ["sale_price", "price_vat"]))
        reg_p = parse_price(get_child_text(item, ["price_before_discount", "old_price", "standard_price", "rrp", "price"]))

        if sale_p > 0 and reg_p > sale_p:
            cena_nova = sale_p
            cena_stara = reg_p
        elif sale_p > 0:
            cena_nova = sale_p
            cena_stara = 0.0
        else:
            cena_nova = reg_p
            cena_stara = 0.0

        if not nazov or not url or cena_nova <= 4:
            continue

        kategoria, podtyp = zaradit(feed["obchod"], kat_cesta, nazov)

        zaznam = statistika.setdefault((feed["obchod"], kat_cesta or "(bez kategórie)"),
                                       {"pocet": 0, "ukazky": [], "zobrazene": 0, "zaradenie": ""})
        zaznam["pocet"] += 1
        if len(zaznam["ukazky"]) < 4:
            zaznam["ukazky"].append(nazov[:70])
        if kategoria:
            zaznam["zobrazene"] += 1
            zaznam["zaradenie"] = kategoria

        if not kategoria:
            continue

        if cena_stara > cena_nova:
            zlava = round(((cena_stara - cena_nova) / cena_stara) * 100)
        else:
            zlava = 0
            cena_stara = cena_nova

        if count_added >= 2000:
            continue
        count_added += 1

        podtyp_nazov = PODTYPY.get(podtyp) if kategoria == "kavovary" else POPISY[kategoria]
        produkty.append({
            "nazov": nazov,
            "kategoria": kategoria,
            "podtyp": podtyp,
            "podtyp_nazov": podtyp_nazov,
            "povodna_cena": cena_stara,
            "akciova_cena": cena_nova,
            "zlava": zlava,
            "obrazok": img,
            "ikona": IKONY[kategoria],
            "link": make_aff_link(url),
            "obchod": feed["obchod"],
            "znacka": znacka.strip() if znacka else "",
        })

    print(f"Pridanych z {feed['obchod']}: {count_added}")

# Zjednotenie značiek (De'Longhi / DeLonghi / De Longhi = jedna značka)
zobrazenie_znacky = {}
for p in produkty:
    k = kluc_znacky(p["znacka"]) if p["znacka"] else ""
    if k and k not in zobrazenie_znacky:
        zobrazenie_znacky[k] = p["znacka"]
    p["znacka_kluc"] = k or "ine"
    p["znacka_nazov"] = zobrazenie_znacky.get(k, "Iné")

produkty.sort(key=lambda x: x["zlava"], reverse=True)

e = lambda s: html.escape(str(s), quote=True)

karty = []
for p in produkty:
    media = (f'<img src="{e(p["obrazok"])}" alt="{e(p["nazov"])}" class="card-img" loading="lazy">'
             if p["obrazok"] else f'<div class="placeholder-icon">{p["ikona"]}</div>')
    badge_html = f'<span class="badge">-{p["zlava"]} %</span>' if p["zlava"] > 0 else ""
    old_price_html = f'<span class="price-old">{p["povodna_cena"]:.2f} €</span>' if p["povodna_cena"] > p["akciova_cena"] else ""
    hladany_text = (p["nazov"] + " " + p["znacka_nazov"]).lower()

    karty.append(
        f'<article class="card" data-name="{e(hladany_text)}" data-category="{p["kategoria"]}" data-subtype="{p["podtyp"]}" '
        f'data-brand="{e(p["znacka_kluc"])}" data-brandname="{e(p["znacka_nazov"])}" '
        f'data-price="{p["akciova_cena"]}" data-discount="{p["zlava"]}">'
        f'<div class="card-img-wrap">{badge_html}{media}</div>'
        f'<div class="card-body"><div class="shop-name">{e(p["obchod"])} • {e(p["podtyp_nazov"])}</div><h2 class="product-title">{e(p["nazov"])}</h2>'
        f'<div class="card-footer"><div class="price-box"><span class="price-new">{p["akciova_cena"]:.2f} €</span>{old_price_html}</div>'
        f'<a href="{e(p["link"])}" target="_blank" rel="nofollow sponsored" class="btn">Pozrieť akciu v obchode →</a></div></div></article>'
    )

try:
    from zoneinfo import ZoneInfo
    cas = datetime.now(ZoneInfo("Europe/Bratislava")).strftime("%d.%m.%Y %H:%M")
except Exception:
    cas = datetime.now().strftime("%d.%m.%Y %H:%M") + " UTC"

with open("sablona.html", "r", encoding="utf-8") as f:
    sablona = f.read()

sablona = sablona.replace("__DNES__", cas)
sablona = sablona.replace("__KARTY__", "\n".join(karty))

with open("public/index.html", "w", encoding="utf-8") as f:
    f.write(sablona)

# Správa o kategóriách z feedov
with open("public/kategorie.txt", "w", encoding="utf-8") as f:
    f.write(f"Aktualizované: {cas}\n")
    if zlyhane_feedy:
        f.write("POZOR, tieto feedy sa nepodarilo stiahnuť: " + ", ".join(zlyhane_feedy) + "\n")
    f.write("\n=== SKRYTÉ KATEGÓRIE (nie sú v mapovanie.py, na webe sa nezobrazujú) ===\n")
    f.write("obchod | kategória | počet na sklade | ukážky\n")
    for (obchod, kat), z in sorted(statistika.items(), key=lambda x: (x[0][0], -x[1]["pocet"])):
        if z["zobrazene"] == 0:
            f.write(f"{obchod} | {kat} | {z['pocet']} | " + " ; ".join(z["ukazky"]) + "\n")
    f.write("\n=== ZOBRAZENÉ KATEGÓRIE ===\n")
    f.write("obchod | kategória | počet na sklade | zobrazených | záložka | ukážky\n")
    for (obchod, kat), z in sorted(statistika.items(), key=lambda x: (x[0][0], -x[1]["pocet"])):
        if z["zobrazene"] > 0:
            f.write(f"{obchod} | {kat} | {z['pocet']} | {z['zobrazene']} | {z['zaradenie']} | " + " ; ".join(z["ukazky"]) + "\n")

print(f"Hotovo! Celkovy pocet produktov na webe: {len(produkty)}")
if zlyhane_feedy:
    print("POZOR, nestiahnute feedy: " + ", ".join(zlyhane_feedy))
