import os
from datetime import datetime

os.makedirs("public", exist_ok=True)

produkty = [
    {"nazov": "De'Longhi Magnifica S ECAM 22.112.B", "kategoria": "kavovary", "povodna_cena": 349.00, "akciova_cena": 279.00, "zlava": 20, "obrazok": "", "ikona": "☕", "link": "#", "obchod": "Ukážkový e-shop"},
    {"nazov": "Výberová zrnková káva Brazília 100% Arabica 1 kg", "kategoria": "kava", "povodna_cena": 26.90, "akciova_cena": 18.90, "zlava": 30, "obrazok": "", "ikona": "🫘", "link": "#", "obchod": "Ukážková pražiareň"},
    {"nazov": "JURA E8 Piano Black (EC)", "kategoria": "kavovary", "povodna_cena": 1199.00, "akciova_cena": 999.00, "zlava": 17, "obrazok": "", "ikona": "☕", "link": "#", "obchod": "Ukážkový e-shop"},
    {"nazov": "Espresso zmes Taliansko – tmavé praženie 1 kg", "kategoria": "kava", "povodna_cena": 22.50, "akciova_cena": 15.90, "zlava": 29, "obrazok": "", "ikona": "🫘", "link": "#", "obchod": "Ukážková pražiareň"}
]

karty = []
for p in produkty:
    media = f'<img src="{p["obrazok"]}" alt="{p["nazov"]}" class="card-img">' if p["obrazok"] else f'<div class="placeholder-icon">{p.get("ikona", "☕")}</div>'
    karty.append(
        f'<article class="card" data-name="{p["nazov"].lower()}" data-category="{p["kategoria"]}" data-price="{p["akciova_cena"]}" data-discount="{p["zlava"]}">'
        f'<div class="card-img-wrap"><span class="badge">-{p["zlava"]} %</span>{media}</div>'
        f'<div class="card-body"><div class="shop-name">{p["obchod"]}</div><h2 class="product-title">{p["nazov"]}</h2>'
        f'<div class="card-footer"><div class="price-box"><span class="price-new">{p["akciova_cena"]:.2f} €</span><span class="price-old">{p["povodna_cena"]:.2f} €</span></div>'
        f'<a href="{p["link"]}" target="_blank" rel="nofollow sponsored" class="btn">Pozrieť akciu v obchode →</a></div></div></article>'
    )

with open("sablona.html", "r", encoding="utf-8") as f:
    html = f.read()

html = html.replace("__DNES__", datetime.now().strftime("%d.%m.%Y"))
html = html.replace("__KARTY__", "\n".join(karty))

with open("public/index.html", "w", encoding="utf-8") as f:
    f.write(html)

print("Hotovo")
