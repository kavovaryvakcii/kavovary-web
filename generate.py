import os
import re
import urllib.parse
from datetime import datetime
import requests
from bs4 import BeautifulSoup

os.makedirs("public", exist_ok=True)

CHID = "pHNF5Pnw"

FEEDS = [
    {"obchod": "Coffeein.sk", "typ": "google", "url": "https://coffeein.sk/gm-products.xml", "iba_zlavy": False},
    {"obchod": "Klarstein.sk", "typ": "heureka", "url": "https://feeds.mergado.com/klarstein-sk-sk-klarstein-dognet-1cf9ab7c340088de294a3ccf180f2b4f.xml", "iba_zlavy": True},
    {"obchod": "4Home.sk", "typ": "google", "url": "https://www.4home.sk/export/google-products.xml", "iba_zlavy": True},
    {"obchod": "Tchibo.sk", "typ": "heureka", "url": "https://productsup.io", "iba_zlavy": True},
    {"obchod": "MilenialCafe.sk", "typ": "heureka", "url": "https://www.milenialcafe.sk/heureka/export/products.xml", "iba_zlavy": False},
]

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "sk-SK,sk;q=0.9,cs;q=0.8,en;q=0.7"
}

KAVOVAR_SLOVA = ["kávovar", "kavovar", "espresso", "espreso", "cafissimo"]
KAVA_SLOVA = ["zrnková káva", "zrnkova kava", "pražená káva", "prazena kava", "100% arabica", "výberová káva", "vyberova kava", "káva zrnková"]
VYLUCIT_SLOVA = ["odvápňovač", "odvapnovac", "filter", "čistiace", "cistiace", "tablety", "šálka", "salka", "pohár", "pohar", "kanvica", "kanvička", "utierka", "kefka", "tesnenie", "nádoba", "nadoba", "držiak", "drziak", "stojan", "kryt", "lyžička", "lyzicka", "sirup", "čaj", "caj", "kapsule", "kapsúl","sviečk", "svieck", "obliečk", "deka", "vankúš", "uterák", "kober"]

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

def get_tag_text(parent, names):
    for name in names:
        el = parent.find(name)
        if el and el.text:
            return el.text.strip()
    return ""

produkty = []

for feed in FEEDS:
    print(f"Stahujem {feed['obchod']}...")
    try:
        resp = requests.get(feed["url"], headers=HEADERS, timeout=50)
        resp.raise_for_status()
        resp.encoding = resp.apparent_encoding or "utf-8"
        soup = BeautifulSoup(resp.text, "lxml-xml")
    except Exception as e:
        print(f"Chyba pri {feed['obchod']}: {e}")
        continue

    items = soup.find_all("SHOPITEM") if feed["typ"] == "heureka" else soup.find_all("item")
    print(f"Najdenych poloziek v XML {feed['obchod']}: {len(items)}")
    count_added = 0

    for item in items:
        if feed["typ"] == "heureka":
            nazov = get_tag_text(item, ["PRODUCTNAME", "PRODUCT"])
            url = get_tag_text(item, ["URL"])
            img = get_tag_text(item, ["IMGURL"])
            kat_text = get_tag_text(item, ["CATEGORYTEXT"])
            cena_nova = parse_price(get_tag_text(item, ["PRICE_VAT"]))
            cena_stara = parse_price(get_tag_text(item, ["PRICE_BEFORE_DISCOUNT", "OLD_PRICE", "STANDARD_PRICE"]))
        else:
            nazov = get_tag_text(item, ["g:title", "title"])
            url = get_tag_text(item, ["g:link", "link"])
            img = get_tag_text(item, ["g:image_link", "image_link"])
            kat_text = get_tag_text(item, ["g:product_type", "g:google_product_category", "product_type"])
            bezna = parse_price(get_tag_text(item, ["g:price", "price"]))
            akciova = parse_price(get_tag_text(item, ["g:sale_price", "sale_price"]))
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
        if count_added >= 45:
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
