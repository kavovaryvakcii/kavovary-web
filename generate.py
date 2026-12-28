import os
import re
import json
import time
import html
import unicodedata
import urllib.parse
import xml.etree.ElementTree as ET
from datetime import datetime
from curl_cffi import requests

from mapovanie import MAPA, PREPISY

os.makedirs("public", exist_ok=True)


# Každý obchod môže mať viac adries feedu. Skúšajú sa po poradí, kým jedna nefunguje.
# "format": "xml" (predvolené) alebo "jsonl". "vzorky": True = do vzorky_feedov.txt sa uložia prvé 2 záznamy na kontrolu.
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
    {"obchod": "Electronic-star.sk", "vzorky": True, "urls": [
        "https://feeds.mergado.com/electronic-star-sk-sk-e-star-dognet-2f767fea44644f1e97cb3673e2f66b9f.xml",
    ]},
    {"obchod": "DeLonghi.com", "vzorky": True, "urls": [
        # Adresa feedu bez tokenu (tá, na ktorú presmeruje tokenová adresa z Dognetu).
        # Tokenovú adresu nedávame do kódu, lebo repozitár je verejný.
        os.environ.get("DELONGHI_FEED_URL") or "https://productfeeds-downloads.tradedoubler.com/productUnlimitedExport-41791-3038439-2-0-3-0.xml",
    ]},
    {"obchod": "Allegro.sk", "vzorky": True, "format": "jsonl", "urls": [
        "https://dl.product-service.dognet.sk/fp/allegro.sk-electronics.jsonl",
    ]},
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


def priamy_odkaz(product_url):
    """Priama adresa produktu v obchode: bez obalu affiliate siete (Dognet, Tradedoubler) a bez utm_* parametrov."""
    try:
        for _ in range(2):  # Dognet môže obaľovať Tradedoubler
            d = urllib.parse.urlparse(product_url)
            if d.netloc.lower() != "go.dognet.com" and "tradedoubler" not in d.netloc.lower():
                break
            qs = urllib.parse.parse_qs(d.query)
            ciel = qs.get("url") or qs.get("URL")
            if not ciel:
                break
            product_url = ciel[0]
        d = urllib.parse.urlparse(product_url)
        dopyt = "&".join(q for q in d.query.split("&") if q and not q.lower().startswith("utm_"))
        return urllib.parse.urlunparse(d._replace(query=dopyt))
    except ValueError:
        return product_url


def norm_path(p):
    return re.sub(r"\s*[>|]\s*", " > ", (p or "").strip()).lower()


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


def text_of(el):
    t = (el.text or "").strip()
    if t:
        return t
    for sub in el.iter():
        if sub is not el and sub.text and sub.text.strip():
            return sub.text.strip()
    return ""


def najdi_text(item, names):
    """Najprv hľadá medzi priamymi potomkami položky, potom hlbšie."""
    nm = {n.lower() for n in names}
    for ch in list(item):
        if ch.tag.split("}")[-1].lower() in nm:
            t = text_of(ch)
            if t:
                return t
    for el in item.iter():
        if el is item:
            continue
        if el.tag.split("}")[-1].lower() in nm:
            t = text_of(el)
            if t:
                return t
    return ""


def najdi_prvok(item, names):
    nm = {n.lower() for n in names}
    for el in item.iter():
        if el is not item and el.tag.split("}")[-1].lower() in nm and text_of(el):
            return el
    return None


def mena_z_textu(t):
    u = (t or "").upper()
    if "CZK" in u or "KČ" in u or "KC" == u.strip():
        return "CZK"
    if "EUR" in u or "€" in u:
        return "EUR"
    if "PLN" in u or "ZŁ" in u:
        return "PLN"
    if "HUF" in u:
        return "HUF"
    return ""


def zaznamy_xml(feed, root, vzorky):
    items = [el for el in root.iter() if el.tag.split("}")[-1].lower() in ("shopitem", "item")]
    if not items:
        items = [el for el in root.iter() if el.tag.split("}")[-1].lower() == "product"]
    print(f"Najdenych poloziek vo feede {feed['obchod']}: {len(items)}")
    for item in items:
        if feed.get("vzorky") and len(vzorky) < 2:
            vzorky.append(ET.tostring(item, encoding="unicode")[:3000])
        avail = najdi_text(item, ["availability"]).lower()
        instock = najdi_text(item, ["instock", "in_stock"]).lower()
        if "out" in avail or instock in ("false", "0", "no", "nie"):
            continue

        cena_text = najdi_text(item, ["sale_price", "price_vat", "price"])
        pe = najdi_prvok(item, ["price", "price_vat", "sale_price"])
        mena = (najdi_text(item, ["currency", "currency_code", "currencycode"])
                or (pe.attrib.get("currency", "") if pe is not None else "")
                or mena_z_textu(cena_text)).upper()

        yield {
            "nazov": najdi_text(item, ["productname", "product", "title", "name"]),
            "url": najdi_text(item, ["url", "link", "producturl", "product_url"]),
            "img": najdi_text(item, ["imgurl", "image_link", "imageurl", "image_url", "productimage", "image"]),
            "znacka": najdi_text(item, ["brand", "manufacturer"]),
            "kat": (najdi_text(item, ["product_type"]) or najdi_text(item, ["categorytext"])
                    or najdi_text(item, ["categories"]) or najdi_text(item, ["google_product_category"])),
            "sale": parse_price(najdi_text(item, ["sale_price", "price_vat"])),
            "reg": parse_price(najdi_text(item, ["price_before_discount", "old_price", "standard_price", "rrp",
                                                  "previousprice", "oldprice", "price"])),
            "mena": mena,
        }


def ploche(d, pre=""):
    out = {}
    for k, v in d.items():
        key = (pre + str(k)).lower()
        if isinstance(v, dict):
            out.update(ploche(v, key + "."))
        elif isinstance(v, list):
            if v and isinstance(v[0], dict):
                out.update(ploche(v[0], key + "."))
            elif v:
                out[key] = " > ".join(str(x) for x in v) if key.endswith(("categor", "categories", "category_path")) else v[0]
        else:
            out[key] = v
    return out


def vyber(flat, kandidati):
    for kand in kandidati:
        for k, v in flat.items():
            if (k == kand or k.endswith("." + kand)) and v not in (None, "", []):
                return str(v)
    return ""


def zaznamy_jsonl(feed, resp, vzorky):
    pocet = 0
    for raw in resp.iter_lines():
        if not raw:
            continue
        try:
            line = raw.decode("utf-8", errors="replace") if isinstance(raw, bytes) else raw
            d = json.loads(line)
        except Exception:
            continue
        pocet += 1
        if feed.get("vzorky") and len(vzorky) < 2:
            vzorky.append(line[:3000])
        flat = ploche(d) if isinstance(d, dict) else {}
        cena_text = vyber(flat, ["sale_price", "price", "price_vat", "amount"])
        avail = vyber(flat, ["availability", "in_stock", "instock", "available"]).lower()
        if avail in ("out of stock", "out_of_stock", "outofstock", "false", "0", "no"):
            continue
        mena = (vyber(flat, ["currency", "currency_code"]) or mena_z_textu(cena_text)).upper()
        yield {
            "nazov": vyber(flat, ["title", "name", "productname", "product_name"]),
            "url": vyber(flat, ["link", "url", "product_url", "producturl", "offer_url"]),
            "img": vyber(flat, ["image_link", "image", "imgurl", "image_url", "imageurl", "images.url"]),
            "znacka": vyber(flat, ["brand", "manufacturer", "producer"]),
            "kat": vyber(flat, ["product_type", "category_path", "categorytext", "categories", "category", "google_product_category"]),
            "sale": parse_price(vyber(flat, ["sale_price", "price_vat"])),
            "reg": parse_price(vyber(flat, ["price_before_discount", "old_price", "regular_price", "price", "amount"])),
            "mena": mena,
        }
    print(f"Prečítaných riadkov JSONL vo feede {feed['obchod']}: {pocet}")


def zaznamy_feedu(feed, vzorky):
    """Skúša adresy feedu po poradí (XML až 3x každú). Vracia generátor záznamov, alebo None."""
    for url in feed["urls"]:
        if feed.get("format") == "jsonl":
            try:
                resp = requests.get(url, impersonate="chrome", timeout=900, stream=True)
                resp.raise_for_status()
                return zaznamy_jsonl(feed, resp, vzorky)
            except Exception as e:
                print(f"Chyba pri {feed['obchod']} ({url}): {e}")
                continue
        for pokus in range(1, 4):
            try:
                resp = requests.get(url, impersonate="chrome", timeout=120)
                resp.raise_for_status()
                raw = clean_xml(resp.content.decode("utf-8", errors="replace"))
                return zaznamy_xml(feed, ET.fromstring(raw), vzorky)
            except Exception as e:
                print(f"Chyba pri {feed['obchod']} ({url}), pokus {pokus}: {e}")
                time.sleep(3 * pokus)
    return None


produkty = []
statistika = {}  # (obchod, kategória z feedu) -> údaje do kategorie.txt
zlyhane_feedy = []
vzorky_feedov = {}

for feed in FEEDS:
    print(f"Stahujem {feed['obchod']}...")
    vzorky = vzorky_feedov.setdefault(feed["obchod"], [])
    zaznamy = zaznamy_feedu(feed, vzorky)
    if zaznamy is None:
        zlyhane_feedy.append(feed["obchod"])
        continue

    count_added = 0
    try:
        for z in zaznamy:
            nazov, url, img, znacka = z["nazov"], z["url"], z["img"], z["znacka"]
            kat_cesta = z["kat"]
            sale_p, reg_p = z["sale"], z["reg"]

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

            popis_kat = kat_cesta or "(bez kategórie)"
            if z["mena"] and z["mena"] != "EUR":
                popis_kat += f" [mena {z['mena']}, nezobrazuje sa]"
                kategoria, podtyp = None, None
            else:
                kategoria, podtyp = zaradit(feed["obchod"], kat_cesta, nazov)

            zaznam = statistika.setdefault((feed["obchod"], popis_kat),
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
                "link": priamy_odkaz(url),
                "obchod": feed["obchod"],
                "znacka": znacka.strip() if znacka else "",
            })
    except Exception as e:
        print(f"Chyba pri spracovaní feedu {feed['obchod']}: {e}")
        zlyhane_feedy.append(feed["obchod"] + " (čiastočne)")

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
        f'<a href="{e(p["link"])}" target="_blank" rel="nofollow" class="btn">Pozrieť akciu v obchode →</a></div></div></article>'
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
    vypisane = {}
    for (obchod, kat), z in sorted(statistika.items(), key=lambda x: (x[0][0], -x[1]["pocet"])):
        if z["zobrazene"] == 0:
            vypisane[obchod] = vypisane.get(obchod, 0) + 1
            if vypisane[obchod] <= 400:
                f.write(f"{obchod} | {kat} | {z['pocet']} | " + " ; ".join(z["ukazky"]) + "\n")
            elif vypisane[obchod] == 401:
                f.write(f"{obchod} | ... ďalšie kategórie vynechané (najviac 400 na obchod) | | \n")
    f.write("\n=== ZOBRAZENÉ KATEGÓRIE ===\n")
    f.write("obchod | kategória | počet na sklade | zobrazených | záložka | ukážky\n")
    for (obchod, kat), z in sorted(statistika.items(), key=lambda x: (x[0][0], -x[1]["pocet"])):
        if z["zobrazene"] > 0:
            f.write(f"{obchod} | {kat} | {z['pocet']} | {z['zobrazene']} | {z['zaradenie']} | " + " ; ".join(z["ukazky"]) + "\n")

with open("public/vzorky_feedov.txt", "w", encoding="utf-8") as f:
    f.write("Prvé záznamy z nových feedov (na kontrolu štruktúry)\n")
    for obchod, v in vzorky_feedov.items():
        for i, ukazka in enumerate(v):
            f.write(f"\n===== {obchod} #{i + 1} =====\n{ukazka}\n")

print(f"Hotovo! Celkovy pocet produktov na webe: {len(produkty)}")
if zlyhane_feedy:
    print("POZOR, nestiahnute feedy: " + ", ".join(zlyhane_feedy))
