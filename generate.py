import os
import re
import urllib.parse
import xml.etree.ElementTree as ET
from datetime import datetime
from curl_cffi import requests

os.makedirs("public", exist_ok=True)

CHID = "pHNF5Pnw"

FEEDS = [
    {"obchod": "Coffeein.sk", "url": "https://coffeein.sk/gm-products.xml", "iba_zlavy": False},
    {"obchod": "MilenialCafe.sk", "url": "https://www.milenialcafe.sk/heureka/export/products.xml", "iba_zlavy": False},
    {"obchod": "Klarstein.sk", "url": "https://bbg-sk-edge.northeurope.cloudapp.azure.com/feeds/data/google/xml_google_klarstein_sk_SK.xml", "iba_zlavy": True},
    {"obchod": "4Home.sk", "url": "https://www.4home.sk/export/google-products.xml", "iba_zlavy": True},
    {"obchod": "Tchibo.sk", "url": "https://transport.productsup.io/874b47b9e243ab3f3895/channel/656354/dognet_general_gcm.xml", "iba_zlavy": True},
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
    if "go.dognet.com" in product_url:
        return product_url
    encoded = urllib.parse.quote(product_url, safe="")
    return f"https://go.dognet.com/?chid={CHID}&url={encoded}"

def has(text, words):
    return any(w in text for w in words)

# Slová, pri ktorých produkt na web určite nepatrí
HARD_BAD_CAT = ["bytový textil", "nábytok", "oblečenie", "clothing", "apparel", "audio", "záhrada", "upratovanie", "pre deti", "krása a zdravie", "dekorácie", "šport"]
HARD_BAD_TITLE = [
    "sviečk", "svieck", "obliečk", "deka", "vankúš", "uterák", "kober", "tričko", "ponožk", "nohavic", "bunda", "šaty",
    "soľnič", "solnic", "korenič", "korenic", "koreni", "mäso", "maso", "strúhank", "struhank", "sodastream",
    "kniha", "vianoč", "vianoc", "christmas", "perníč", "pernic", "snowy", "dóza", "doza", "mlýnek", "predplatné", "predplatne",
]
COFFEE_WORDS = ["káv", "kav", "espresso", "cappuccino", "latte", "ristretto", "barista", "coffee"]

def detect_machine_subtype(cat_lower, title_lower):
    text = cat_lower + " " + title_lower
    if has(text, ["kapsul", "cafissimo", "nespresso", "dolce gusto", "tassimo"]):
        return "kapsulovy", "Kapsulový kávovar"
    if has(text, ["automatick", "plnoautomat"]):
        return "automaticky", "Automatický kávovar"
    if has(text, ["pákov", "pakov", "portafilt"]) or re.search(r"\b(1[5-9]|2\d)\s?bar", text):
        return "pakovy", "Pákový kávovar"
    return "ostatne", "Prekvapkávač / alternatívne"

def classify_product(title, category_text=""):
    cat = category_text.lower()
    tit = title.lower()

    # 0. Nesúvisiaci tovar
    if has(cat, HARD_BAD_CAT) or has(tit, HARD_BAD_TITLE):
        return None, None, None

    # 1. KÁVA
    if "kapsul" in tit and has(tit, ["stojan", "držiak", "drziak", "zásobník", "zasobnik", "organizér", "organizer"]):
        return "prislusenstvo", "prislusenstvo", "Príslušenstvo"
    if has(tit, ["zrnková káva", "zrnkova kava", "mletá káva", "mleta kava", "100% arabica", "100 % arabica", "100% robusta", "100 % robusta",
                 "degustačná sada", "kapsule cafissimo", "kávové kapsule", "espresso zmes", "cascara", "darčekové balenie s kávou"]):
        return "kava", "kava", "Výberová káva"
    if "kapsul" in tit and has(tit, ["cafissimo", "nespresso", "dolce gusto", "tassimo", "káv", "caffè", "caffe", "espresso", "crema"]) and not has(tit, ["kávovar", "kavovar"]):
        return "kava", "kava", "Výberová káva"
    if has(cat, ["zrnková káva", "zrnkova kava", "mletá káva", "mleta kava", "pražená káva", "kapsule"]) and "kávovar" not in cat and "kavovar" not in cat:
        return "kava", "kava", "Výberová káva"

    # 2. PRÍSLUŠENSTVO podľa názvu (musí byť pred kávovarmi, aby filtre a napeňovače nepadli medzi kávovary)
    starts_accessory = tit.startswith(("filtre", "filter ", "filtr", "kefka", "tamper", "napeňovač", "napenovac", "napeník", "napenik",
                                       "odvápňovač", "odvapnovac", "čistiaci", "cistiaci", "čistič", "cistic", "kanvička", "kanvica",
                                       "šálka", "salka", "hrnček", "hrncek", "mlynček", "mlyncek"))
    accessory_noun = has(tit, ["napeník", "napenik", "napeňovač mlieka", "odklepáv", "odklepav", "kefka", "čistiac", "cistiac", "odvápň", "odvapn",
                               "náhradn", "nahradn", "tesnenie", "držiak filtra", "drziak filtra", "kanvička na mlieko", "tamper"])
    if starts_accessory or accessory_noun:
        # k príslušenstvu pustíme len to, čo súvisí s kávou
        if has(tit, COFFEE_WORDS) or has(tit, ["napeník", "napenik", "napeňovač mlieka", "napenovac mlieka", "tamper", "kanvička na mlieko", "držiak filtra", "hario", "aeropress", "chemex", "v60"]):
            machine_noun_in_title = has(tit, ["kávovar", "kavovar", "pákov", "pakov"]) and not starts_accessory and not has(tit, ["napeník", "napenik", "odklepáv", "odklepav"])
            if not machine_noun_in_title:
                return "prislusenstvo", "prislusenstvo", "Príslušenstvo"

    # 3. KÁVOVARY
    machine_title = has(tit, ["kávovar", "kavovar", "espresso stroj", "pákové", "pakove", "pákový", "pakovy", "portafilt", "plnoautomat", "prekvapká",
                              "cafissimo now", "cafissimo pure", "cafissimo mini", "cafissimo milk", "cafissimo easy",
                              "french press", "aeropress", "chemex", "dripper", "hario v60"]) or bool(re.search(r"\bmoka\b|\bmokka\b", tit))
    machine_cat = has(cat, ["kávovary", "kavovary", "espressá", "espressa", "kaffeemaschinen", "espressomaschinen", "moka kanvičky", "french press"])
    not_machine = has(tit, ["odvápňovač", "odvapnovac", "čistiace", "tablety", "náhradná", "nahradna", "tesnenie", "držiak filtra", "filter do"]) or ("kapsul" in tit and not has(tit, ["kávovar", "kavovar"]))
    if (machine_title or machine_cat) and not not_machine:
        sub_code, sub_label = detect_machine_subtype(cat, tit)
        return "kavovary", sub_code, sub_label

    # 4. OSTATNÉ PRÍSLUŠENSTVO (len čo súvisí s kávou)
    if has(tit, ["mlynček na kávu", "mlyncek na kavu", "mlynček na kávové", "čistič kávových", "čistiaci prášok pre kávovary", "odklepáv", "váha na kávu", "tamper"]):
        return "prislusenstvo", "prislusenstvo", "Príslušenstvo"
    if has(cat, ["šálky", "hrnčeky", "salky", "hrnceky", "mlynčeky"]) and has(tit, COFFEE_WORDS):
        return "prislusenstvo", "prislusenstvo", "Príslušenstvo"
    if "príslušenstvo ku kávovarom" in cat or "prislusenstvo ku kavovarom" in cat:
        return "prislusenstvo", "prislusenstvo", "Príslušenstvo"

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
statistika = {}  # (obchod, kategória z feedu) -> {"pocet", "ukazky", "zaradenia"}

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
    print(f"Najdenych poloziek vo feede {feed['obchod']}: {len(items)}")
    count_added = 0

    for item in items:
        avail = get_child_text(item, ["availability"]).lower()
        if "out" in avail:
            continue

        nazov = get_child_text(item, ["productname", "product", "title"])
        url = get_child_text(item, ["url", "link"])
        img = get_child_text(item, ["imgurl", "image_link"])
        kat_text = get_child_text(item, ["categorytext", "product_type", "google_product_category"])
        kat_cela = " | ".join(x for x in [
            get_child_text(item, ["product_type"]),
            get_child_text(item, ["google_product_category"]),
            get_child_text(item, ["categorytext"]),
        ] if x) or "(bez kategórie)"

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

        kategoria, podtyp, podtyp_nazov = classify_product(nazov, kat_text)

        zaznam = statistika.setdefault((feed["obchod"], kat_cela), {"pocet": 0, "ukazky": [], "zaradenia": {}})
        zaznam["pocet"] += 1
        if len(zaznam["ukazky"]) < 3:
            zaznam["ukazky"].append(nazov[:70])
        kluc = kategoria or "nezaradene"
        zaznam["zaradenia"][kluc] = zaznam["zaradenia"].get(kluc, 0) + 1

        if not kategoria:
            continue

        if cena_stara > cena_nova:
            zlava = round(((cena_stara - cena_nova) / cena_stara) * 100)
        else:
            zlava = 0
            cena_stara = cena_nova

        if feed["iba_zlavy"] and zlava < 5:
            continue

        if count_added >= 50:
            continue

        ikona = "☕" if kategoria == "kavovary" else ("🫘" if kategoria == "kava" else "🛠️")

        count_added += 1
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

    print(f"Pridanych z {feed['obchod']}: {count_added}")

produkty.sort(key=lambda x: x["zlava"], reverse=True)

karty = []
for p in produkty:
    media = f'<img src="{p["obrazok"]}" alt="{p["nazov"]}" class="card-img" loading="lazy">' if p["obrazok"] else f'<div class="placeholder-icon">{p["ikona"]}</div>'
    badge_html = f'<span class="badge">-{p["zlava"]} %</span>' if p["zlava"] > 0 else ''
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

with open("public/kategorie.txt", "w", encoding="utf-8") as f:
    f.write("Kategórie z feedov (obchod | kategória | počet produktov na sklade | kam ich teraz zaraďujeme | ukážky)\n\n")
    for (obchod, kat), z in sorted(statistika.items(), key=lambda x: (x[0][0], -x[1]["pocet"])):
        zar = ", ".join(f"{k}={v}" for k, v in sorted(z["zaradenia"].items()))
        f.write(f"{obchod} | {kat} | {z['pocet']} | {zar} | " + " ; ".join(z["ukazky"]) + "\n")

print(f"Hotovo! Celkovy pocet produktov na webe: {len(produkty)}")
