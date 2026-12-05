import os
import re
import urllib.parse
import xml.etree.ElementTree as ET
from datetime import datetime
from curl_cffi import requests

os.makedirs("public", exist_ok=True)

CHID = "pHNF5Pnw"

FEEDS = [
    {"obchod": "Coffeein.sk", "url": "https://coffeein.sk", "iba_zlavy": False},
    {"obchod": "MilenialCafe.sk", "url": "https://milenialcafe.sk", "iba_zlavy": False},
    {"obchod": "Klarstein.sk", "url": "https://azure.com", "iba_zlavy": True},
    {"obchod": "4Home.sk", "url": "https://4home.sk", "iba_zlavy": True},
    {"obchod": "Tchibo.sk", "url": "https://productsup.io", "iba_zlavy": True},
]

def parse_price(val):
    if not val:
        return 0.0
    clean = re.sub(r"[^\d,\.]", "", str(val)).replace(",", ".")
    try:
        return float(clean)
    except ValueError:
        return 0.0

def make_aff_link(product_url):
    if "https://dognet.com" in product_url:
        return product_url
    encoded = urllib.parse.quote(product_url, safe="")
    return f"https://dognet.com{CHID}&url={encoded}"

def detect_machine_subtype(cat_lower, title_lower):
    text = cat_lower + " " + title_lower
    if "kapsul" in text or "cafissimo" in text or "nespresso" in text or "dolce gusto" in text:
        return "kapsulovy", "Kapsulový kávovar"
    if "automatick" in text or "plnoautomat" in text:
        return "automaticky", "Automatický kávovar"
    if "pákov" in text or "pakov" in text:
        return "pakovy", "Pákový kávovar"
    return "ostatne", "Kávovar / Prekvapkávač"

def classify_from_xml(title, category_text):
    cat = category_text.lower()
    tit = title.lower()

    # 1. Kategória priamo z XML stromu e-shopu (najvyššia priorita)
    if any(x in cat for x in ["zrnková káva", "zrnkova kava", "mletá káva", "mleta kava", "pražená káva", "kapsule", "potraviny > káva", "káva >"]):
        if "kávovar" not in cat and "kavovar" not in cat:
            return "kava", "kava", "Výberová káva"

    if any(x in cat for x in ["príslušenstvo ku kávovarom", "prislusenstvo ku kavovarom", "mlynčeky", "mlynceky", "šálky", "kanvice", "čistenie", "odvápňovač"]):
        return "prislusenstvo", "prislusenstvo", "Príslušenstvo"

    if any(x in cat for x in ["kávovary", "kavovary", "espressá", "espressa", "príprava kávy"]):
        # V sekcii "Príprava kávy" oddelíme kanvice/mlynčeky do príslušenstva
        if any(x in tit for x in ["mlynček", "mlyncek", "kanvica", "kanvička", "napeňovač", "napenovac", "odvápňovač", "filter", "šálka", "pohár", "tamper", "čistiace", "tablety", "váha"]):
            return "prislusenstvo", "prislusenstvo", "Príslušenstvo"
        if any(x in tit for x in ["zrnková", "mletá", "kapsule", "arabica", "robusta", "1 kg", "500 g", "250 g"]):
            return "kava", "kava", "Výberová káva"
        sub_code, sub_label = detect_machine_subtype(cat, tit)
        return "kavovary", sub_code, sub_label

    # 2. Záložné zatriedenie, ak e-shop nemá vyplnený strom kategórií (napr. niektoré položky v Google feede)
    if any(x in tit for x in ["zrnková káva", "zrnkova kava", "mletá káva", "100% arabica", "100 % arabica", "degustačná sada", "kapsule cafissimo"]):
        return "kava", "kava", "Výberová káva"

    if any(x in tit for x in ["mlynček na kávu", "mlyncek na kavu", "napeňovač mlieka", "napenovac mlieka", "kanvička na mlieko", "tamper", "odvápňovač"]):
        return "prislusenstvo", "prislusenstvo", "Príslušenstvo"

    if any(x in tit for x in ["kávovar", "kavovar", "espresso stroj", "cafissimo now", "cafissimo pure", "cafissimo mini", "cafissimo milk"]):
        if not any(x in tit for x in ["zrnková", "kapsule", "šálka", "hrnček", "sviečk", "obliečk", "deka"]):
            sub_code, sub_label = detect_machine_subtype(cat, tit)
            return "kavovary", sub_code, sub_label

    return None, None, None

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

produkty = []

for feed in FEEDS:
    print(f"Stahujem {feed['obchod']}...")
    try:
        resp = requests.get(feed["url"], impersonate="chrome", timeout=60)
        resp.raise_for_status()
        raw = clean_xml(resp.content.decode("utf-8", errors="replace"))
        root = ET.fromstring(raw)
    except Exception as e:
        print(f"Chyba pri {feed['obchod']}: {e}")
        continue

    items = [el for el in root.iter() if el.tag.split("}")[-1].lower() in ("shopitem", "item")]
    print(f"Celkom poloziek {feed['obchod']}: {len(items)}")
    for sample in items[:3]:
        print("  Kategoria:", get_child_text(sample, ["categorytext", "product_type", "google_product_category"]), "| Nazov:", get_child_text(sample, ["productname", "product", "title"]))
    count_added = 0

    for item in items:
        avail = get_child_text(item, ["availability"]).lower()
        if "out" in avail:
            continue

        nazov = get_child_text(item, ["productname", "product", "title"])
        url = get_child_text(item, ["url", "link"])
        img = get_child_text(item, ["imgurl", "image_link"])
        kat_text = get_child_text(item, ["categorytext", "product_type", "google_product_category"])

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

        kategoria, podtyp, podtyp_nazov = classify_from_xml(nazov, kat_text)
        if not kategoria:
            continue

        if cena_stara > cena_nova:
            zlava = round(((cena_stara - cena_nova) / cena_stara) * 100)
        else:
            zlava = 0
            cena_stara = cena_nova

        if feed["iba_zlavy"] and zlava < 5:
            continue

        ikona = "☕" if kategoria == "kavovary" else ("🫘" if kategoria == "kava" else "🛠️")

        produkty.append({
            "nazov": nazov,
            "kategoria": kategoria,
            "podtyp": podtyp,
            "podtyp_nazov": podtyp_nazov,
            "povodna_cena": cena_stara,
            "akciova_cena": cena_nova,
            "zlava": zlava,
            "obrazok": img,
            "ikona": ikona,
            "link": make_aff_link(url),
            "obchod": feed["obchod"]
        })
        count_added += 1
        if count_added >= 50:
            break

    print(f"Pridanych z {feed['obchod']}: {count_added}")

produkty.sort(key=lambda x: x["zlava"], reverse=True)

karty = []
for p in produkty:
    media = f'<img src="{p["obrazok"]}" alt="{p["nazov"]}" class="card-img" loading="lazy">' if p["obrazok"] else f'<div class="placeholder-icon">{p["ikona"]}</div>'
    badge_html = f'<span class="badge">-{p["zlava"]} %</span>' if p["zlava"] > 0 else '<span class="badge" style="background:#92400e;">AKCIA</span>'
    old_price_html = f'<span class="price-old">{p["povodna_cena"]:.2f} €</span>' if p["povodna_cena"] > p["akciova_cena"] else ""

    karty.append(
        f'<article class="card" data-name="{p["nazov"].lower()}" data-category="{p["kategoria"]}" data-subtype="{p["podtyp"]}" data-price="{p["akciova_cena"]}" data-discount="{p["zlava"]}">'
        f'<div class="card-img-wrap">{badge_html}{media}</div>'
        f'<div class="card-body"><div class="shop-name">{p["obchod"]} • {p["podtyp_nazov"]}</div><h2 class="product-title">{p["nazov"]}</h2>'
        f'<div class="card-footer"><div class="price-box"><span class="price-new">{p["akciova_cena"]:.2f} €</span>{old_price_html}</div>'
        f'<a href="{p["link"]}" target="_blank" rel="nofollow sponsored" class="btn">Pozrieť akciu v obchode →</a></div></div></article>'
    )

with open("sablona.html", "r", encoding="utf-8") as f:
    html = f.read()

html = html.replace("__DNES__", datetime.now().strftime("%d.%m.%Y"))
html = html.replace("__KARTY__", "\n".join(karty))

with open("public/index.html", "w", encoding="utf-8") as f:
    f.write(html)

print(f"Hotovo! Celkovy pocet produktov na webe: {len(produkty)}")
