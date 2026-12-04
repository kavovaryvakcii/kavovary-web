import os
import re
import urllib.parse
import xml.etree.ElementTree as ET
from datetime import datetime
import requests

os.makedirs("public", exist_ok=True)

CHID = "pHNF5Pnw"

FEEDS = [
    {"obchod": "Coffeein.sk", "typ": "google", "url": "https://coffeein.sk", "iba_zlavy": False},
    {"obchod": "MilenialCafe.sk", "typ": "heureka", "url": "https://milenialcafe.sk", "iba_zlavy": False},
    {"obchod": "Klarstein.sk", "typ": "heureka", "url": "https://mergado.com", "iba_zlavy": True},
    {"obchod": "4Home.sk", "typ": "google", "url": "https://4home.sk", "iba_zlavy": True},
    {"obchod": "Tchibo.sk", "typ": "heureka", "url": "https://productsup.io", "iba_zlavy": True},
]

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Accept": "application/xml,text/xml,application/xhtml+xml,text/html;q=0.9,*/*;q=0.8",
    "Accept-Language": "sk-SK,sk;q=0.9,cs;q=0.8,en;q=0.7",
    "Referer": "https://google.sk"
}

KAVOVAR_SLOVA = ["kávovar", "kavovar", "espresso", "espreso", "cafissimo", "cappuccino", "latte"]
KAVA_SLOVA = ["zrnková káva", "zrnkova kava", "pražená káva", "prazena kava", "100% arabica", "výberová káva", "vyberova kava", "káva zrnková"]
VYLUCIT_SLOVA = ["odvápňovač", "odvapnovac", "filter", "čistiace", "cistiace", "tablety", "šálka", "salka", "pohár", "pohar", "kanvica", "kanvička", "utierka", "kefka", "tesnenie", "nádoba", "nadoba", "držiak", "drziak", "stojan", "kryt", "lyžička", "lyzicka", "sirup", "čaj", "caj", "kapsule", "kapsúl"]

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

def classify_product(title, category_text=""):
    full = (title + " " + category_text).lower()
    if any(bad in full for bad in VYLUCIT_SLOVA):
        return None
    if any(kw in full for kw in KAVOVAR_SLOVA):
        return "kavovary"
    if any(kw in full for kw in KAVA_SLOVA):
        return "kava"
    return None

def clean_xml(text):
    text = re.sub(r"&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)", "&amp;", text)
    text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", text)
    return text

produkty = []

for feed in FEEDS:
    print(f"Stahujem {feed['obchod']}...")
    try:
        resp = requests.get(feed["url"], headers=HEADERS, timeout=45)
        resp.raise_for_status()
        resp.encoding = resp.apparent_encoding or "utf-8"
        raw_text = clean_xml(resp.text)
        root = ET.fromstring(raw_text)
    except Exception as e:
        print(f"Chyba pri {feed['obchod']}: {e}")
        continue

    items = root.findall(".//SHOPITEM") if feed["typ"] == "heureka" else root.findall(".//{http://google.com}item") or root.findall(".//item")
    count_added = 0

    for item in items:
        if feed["typ"] == "heureka":
            nazov = (item.findtext("PRODUCTNAME") or item.findtext("PRODUCT") or "").strip()
            url = (item.findtext("URL") or "").strip()
            img = (item.findtext("IMGURL") or "").strip()
            kat_text = (item.findtext("CATEGORYTEXT") or "").strip()
            cena_nova = parse_price(item.findtext("PRICE_VAT"))
            cena_stara = parse_price(item.findtext("PRICE_BEFORE_DISCOUNT") or item.findtext("OLD_PRICE") or item.findtext("STANDARD_PRICE"))
        else:
            ns = "{http://google.com}"
            nazov = (item.findtext("title") or item.findtext(f"{ns}title") or "").strip()
            url = (item.findtext("link") or item.findtext(f"{ns}link") or "").strip()
            img = (item.findtext(f"{ns}image_link") or item.findtext("image_link") or "").strip()
            kat_text = (item.findtext(f"{ns}product_type") or item.findtext(f"{ns}google_product_category") or "").strip()
            bezna = parse_price(item.findtext(f"{ns}price") or item.findtext("price"))
            akciova = parse_price(item.findtext(f"{ns}sale_price") or item.findtext("sale_price"))
            if akciova > 0 and akciova < bezna:
                cena_nova = akciova
                cena_stara = bezna
            else:
                cena_nova = bezna
                cena_stara = 0.0

        if not nazov or not url or cena_nova <= 5:
            continue

        kategoria = classify_product(nazov, kat_text)
        if not kategoria:
            continue

        if cena_stara > cena_nova:
            zlava = round(((cena_stara - cena_nova) / cena_stara) * 100)
        else:
            zlava = 0
            cena_stara = cena_nova

        if feed["iba_zlavy"] and zlava < 5:
            continue

        produkty.append({
            "nazov": nazov,
            "kategoria": kategoria,
            "povodna_cena": cena_stara,
            "akciova_cena": cena_nova,
            "zlava": zlava,
            "obrazok": img,
            "ikona": "☕" if kategoria == "kavovary" else "🫘",
            "link": make_aff_link(url),
            "obchod": feed["obchod"]
        })
        count_added += 1
        if count_added >= 40:
            break

    print(f"Pridanych z {feed['obchod']}: {count_added}")

produkty.sort(key=lambda x: x["zlava"], reverse=True)

karty = []
for p in produkty:
    media = f'<img src="{p["obrazok"]}" alt="{p["nazov"]}" class="card-img" loading="lazy">' if p["obrazok"] else f'<div class="placeholder-icon">{p["ikona"]}</div>'
    badge_html = f'<span class="badge">-{p["zlava"]} %</span>' if p["zlava"] > 0 else '<span class="badge" style="background:#92400e;">AKCIA</span>'
    old_price_html = f'<span class="price-old">{p["povodna_cena"]:.2f} €</span>' if p["povodna_cena"] > p["akciova_cena"] else ""

    karty.append(
        f'<article class="card" data-name="{p["nazov"].lower()}" data-category="{p["kategoria"]}" data-price="{p["akciova_cena"]}" data-discount="{p["zlava"]}">'
        f'<div class="card-img-wrap">{badge_html}{media}</div>'
        f'<div class="card-body"><div class="shop-name">{p["obchod"]}</div><h2 class="product-title">{p["nazov"]}</h2>'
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
