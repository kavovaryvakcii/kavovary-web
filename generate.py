import os
import re
import urllib.parse
from datetime import datetime
from bs4 import BeautifulSoup
import requests

os.makedirs("public", exist_ok=True)

FEEDS = [
    {
        "obchod": "Coffeein.sk",
        "url": "https://coffeein.sk/gm-products.xml",
        "iba_zlavy": False,
        "aff_base": "https://dognet.com"
    },
    {
        "obchod": "MilenialCafe.sk",
        "url": "https://www.milenialcafe.sk/google/export/products.xml",
        "iba_zlavy": False,
        "aff_base": "https://dognet.com"
    },
    {
        "obchod": "Klarstein.sk",
        "url": "https://feeds.mergado.com/klarstein-sk-sk-klarstein-dognet-1cf9ab7c340088de294a3ccf180f2b4f.xml",
        "iba_zlavy": True,
        "aff_base": "https://dognet.com"
    },
    {
        "obchod": "4Home.sk",
        "url": "https://www.4home.sk/export/google-products.xml",
        "iba_zlavy": True,
        "aff_base": "https://dognet.com"
    },
    {
        "obchod": "Tchibo.sk",
        "url": "https://transport.productsup.io/874b47b9e243ab3f3895/channel/656355/dognet_catalogue_heureka.xml",
        "iba_zlavy": False,
        "aff_base": "https://dognet.com"
    },
]

def parse_price(val):
    if not val:
        return 0.0
    clean = re.sub(r"[^\d,\.]", "", str(val)).replace(",", ".")
    try:
        return float(clean)
    except ValueError:
        return 0.0

def make_aff_link(product_url, aff_base):
    clean_url = product_url.strip()
    if "dognet." in clean_url:
        return clean_url
    encoded = urllib.parse.quote(clean_url, safe="")
    return f"{aff_base}{encoded}"

def detect_machine_subtype(cat_lower, title_lower):
    text = cat_lower + " " + title_lower
    if any(k in text for k in ["kapsul", "cafissimo", "nespresso", "dolce gusto", "tassimo"]):
        return "kapsulovy", "Kapsulový kávovar"
    if any(k in text for k in ["automatick", "plnoautomat"]):
        return "automaticky", "Automatický kávovar"
    if any(k in text for k in ["pákov", "pakov"]):
        return "pakovy", "Pákový kávovar"
    return "ostatne", "Kávovar / Prekvapkávač"

def classify_product(title, category_text=""):
    cat = category_text.lower()
    tit = title.lower()

    if any(bad in cat for bad in ["bytový textil", "nábytok", "oblečenie", "clothing", "apparel", "audio", "záhrada", "upratovanie", "pre deti", "krása a zdravie", "dekorácie"]):
        return None, None, None
    if any(bad in tit for bad in ["sviečk", "svieck", "obliečk", "deka", "vankúš", "uterák", "kober", "tričko", "ponožk", "nohavic", "bunda", "šaty", "mlynček na mäso", "mlynček na strúhanku", "soľnička", "korenička", "menáž"]):
        return None, None, None

    if any(x in cat for x in ["zrnková káva", "zrnkova kava", "mletá káva", "mleta kava", "pražená káva", "kapsule", "degustačná sada", "espresso premium"]):
        if "kávovar" not in cat and "kavovar" not in cat:
            return "kava", "kava", "Výberová káva"
    if any(x in tit for x in ["zrnková káva", "zrnkova kava", "mletá káva", "100% arabica", "100 % arabica", "100% robusta", "degustačná sada", "kapsule cafissimo", "kávové kapsule", "espresso zmes"]):
        return "kava", "kava", "Výberová káva"

    is_kavovar_cat = any(x in cat for x in ["kávovary", "kavovary", "espressá", "espressa", "kaffeemaschinen", "espressomaschinen"])
    is_kavovar_tit = any(x in tit for x in ["kávovar", "kavovar", "espresso stroj", "cafissimo now", "cafissimo pure", "cafissimo mini", "cafissimo milk", "cafissimo easy"])
    is_not_machine = any(x in tit for x in ["kapsule", "odvápňovač", "odvapnovac", "čistiace", "cistiace", "čistiaci", "cistiaci", "tablety", "prášok", "prasok", "náhradná", "nahradna", "tesnenie", "držiak filtra", "filter", "filtre", "kanvica", "kanvička", "kanvicka", "tamper", "odklepávač", "odklepavac", "napeník", "napenik", "napeňovač", "napenovac", "kefka", "dripper", "french press", "šálka", "hrnček"])

    if (is_kavovar_cat or is_kavovar_tit) and not is_not_machine:
        if not tit.startswith(("mlynček", "mlyncek", "šálka", "salka", "hrnček", "hrncek", "napeňovač", "napenovac", "kanvica", "kanvička", "tamper")):
            sub_code, sub_label = detect_machine_subtype(cat, tit)
            return "kavovary", sub_code, sub_label

    if any(x in cat for x in ["šálky", "hrnčeky", "mlynčeky", "french press", "moka kanvičky", "príslušenstvo ku kávovarom", "darčekové sety a šálky"]):
        if "korenie" not in tit and "čajník" not in tit:
            return "prislusenstvo", "prislusenstvo", "Príslušenstvo"
    if any(x in tit for x in ["mlynček na kávu", "mlyncek na kavu", "napeňovač mlieka", "napenovac mlieka", "šálka na espresso", "šálka na cappuccino", "odvápňovač", "odvapnovac", "tamper", "čistiace tablety", "kanvička na mlieko"]):
        return "prislusenstvo", "prislusenstvo", "Príslušenstvo"

    return None, None, None

def get_tag_val(item, names):
    for name in names:
        tag = item.find(lambda t: t.name and t.name.split(":")[-1].lower() == name.lower())
        if tag:
            txt = tag.get_text(strip=True)
            if txt:
                return txt
            if tag.has_attr("href") and tag["href"].strip():
                return tag["href"].strip()
    return ""

produkty = []

headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Accept": "application/xml,text/xml,*/*;q=0.9",
}

for feed in FEEDS:
    print(f"Stahujem {feed['obchod']}...")
    try:
        resp = requests.get(feed["url"], headers=headers, timeout=60)
        resp.raise_for_status()
        text = resp.content.decode("utf-8", errors="replace")
        soup = BeautifulSoup(text, "xml")
    except Exception as e:
        print(f"Chyba pri {feed['obchod']}: {e}")
        continue

    items = soup.find_all(lambda t: t.name and t.name.split(":")[-1].lower() in ("shopitem", "item"))
    print(f"Najdenych poloziek vo feede {feed['obchod']}: {len(items)}")
    count_added = 0

    for item in items:
        avail = get_tag_val(item, ["availability"]).lower()
        if "out" in avail:
            continue

        nazov = get_tag_val(item, ["productname", "product", "title"])
        url = get_tag_val(item, ["url", "link", "product_url", "deeplink", "mobile_link"])
        img = get_tag_val(item, ["imgurl", "image_link"])
        kat_text = get_tag_val(item, ["categorytext", "product_type", "google_product_category"])

        sale_p = parse_price(get_tag_val(item, ["sale_price", "price_vat"]))
        reg_p = parse_price(get_tag_val(item, ["price_before_discount", "old_price", "standard_price", "rrp", "price"]))

        if sale_p > 0 and reg_p > sale_p:
            cena_nova = sale_p
            cena_stara = reg_p
        elif sale_p > 0:
            cena_nova = sale_p
            cena_stara = 0.0
        else:
            cena_nova = reg_p
            cena_stara = 0.0

        # Klarstein Mergado feed uvádza zľavu v percentách v tagu DISCOUNT_PERCENTAGE_PERCENT
        disc_pct = parse_price(get_tag_val(item, ["discount_percentage_percent"]))
        if disc_pct > 0 and cena_stara == 0.0 and cena_nova > 0:
            cena_stara = round(cena_nova / (1 - disc_pct / 100), 2)

        if not nazov or not url or cena_nova <= 4:
            continue

        kategoria, podtyp, podtyp_nazov = classify_product(nazov, kat_text)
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
            "link": make_aff_link(url, feed["aff_base"]),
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
