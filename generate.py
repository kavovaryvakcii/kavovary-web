import os
from datetime import datetime

os.makedirs("public", exist_ok=True)

# Ukážkové dáta (po schválení XML feedu v Dognete ich nahradíme reálnymi produktmi z e-shopov)
produkty = [
    {
        "nazov": "De'Longhi Magnifica S ECAM 22.112.B",
        "povodna_cena": 349.00,
        "akciova_cena": 279.00,
        "zlava": 20,
        "obrazok": "data:image/svg+xml,%3Csvg xmlns='http://w3.org' width='400' height='250' viewBox='0 0 400 250'%3E%3Crect width='400' height='250' fill='%23f5f5f4'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='20' fill='%2378716c'%3E☕ Automatický kávovar%3C/text%3E%3C/svg%3E",
        "link": "#",
        "obchod": "Ukážkový e-shop"
    },
    {
        "nazov": "Výberová zrnková káva Brazília 100% Arabica 1 kg",
        "povodna_cena": 26.90,
        "akciova_cena": 18.90,
        "zlava": 30,
        "obrazok": "data:image/svg+xml,%3Csvg xmlns='http://w3.org' width='400' height='250' viewBox='0 0 400 250'%3E%3Crect width='400' height='250' fill='%23fef3c7'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='20' fill='%2392400e'%3E🫘 Zrnková káva 1 kg%3C/text%3E%3C/svg%3E",
        "link": "#",
        "obchod": "Ukážková pražiareň"
    },
    {
        "nazov": "JURA E8 Piano Black (EC)",
        "povodna_cena": 1199.00,
        "akciova_cena": 999.00,
        "zlava": 17,
        "obrazok": "data:image/svg+xml,%3Csvg xmlns='http://w3.org' width='400' height='250' viewBox='0 0 400 250'%3E%3Crect width='400' height='250' fill='%23e7e5e4'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='20' fill='%2344403c'%3E☕ Prémiový kávovar%3C/text%3E%3C/svg%3E",
        "link": "#",
        "obchod": "Ukážkový e-shop"
    }
]

dnes = datetime.now().strftime("%d.%m.%Y")

karty_html = ""
for p in produkty:
    karty_html += f"""
    <article class="card">
        <div class="card-img-wrap">
            <span class="badge">-{p['zlava']} %</span>
            <img src="{p['obrazok']}" alt="{p['nazov']}" class="card-img">
        </div>
        <div class="card-body">
            <div class="shop-name">{p['obchod']}</div>
            <h2 class="product-title">{p['nazov']}</h2>
            <div class="card-footer">
                <div class="price-box">
                    <span class="price-new">{p['akciova_cena']:.2f} €</span>
                    <span class="price-old">{p['povodna_cena']:.2f} €</span>
                </div>
                <a href="{p['link']}" target="_blank" rel="nofollow sponsored" class="btn">
                    Pozrieť akciu v obchode →
                </a>
            </div>
        </div>
    </article>
    """

html = f"""<!DOCTYPE html>
<html lang="sk">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Kávovary v akcii – Najlepšie zľavy na kávovary a zrnkovú kávu</title>
    <style>
        :root {{
            --bg: #fafaf9;
            --card-bg: #ffffff;
            --primary: #451a03;
            --accent: #92400e;
            --accent-hover: #78350f;
            --text: #1c1917;
            --muted: #78716c;
            --border: #e7e5e4;
            --red: #dc2626;
        }}
        * {{ box-sizing: border-box; margin: 0; padding: 0; }}
        body {{
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: var(--bg);
            color: var(--text);
            line-height: 1.5;
        }}
        header {{
            background: linear-gradient(135deg, #290f02 0%, #451a03 100%);
            color: #ffffff;
            padding: 3rem 1.5rem;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }}
        .container {{
            max-width: 1140px;
            margin: 0 auto;
        }}
        header h1 {{
            font-size: 2.2rem;
            font-weight: 800;
            margin-bottom: 0.5rem;
            letter-spacing: -0.02em;
        }}
        header p.subtitle {{
            color: #fde68a;
            font-size: 1.1rem;
            max-width: 650px;
        }}
        header p.updated {{
            color: #fbbf24;
            font-size: 0.85rem;
            margin-top: 1rem;
            opacity: 0.9;
        }}
        main {{
            padding: 2.5rem 1.5rem;
        }}
        .grid {{
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
            gap: 1.5rem;
        }}
        .card {{
            background: var(--card-bg);
            border: 1px solid var(--border);
            border-radius: 16px;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            box-shadow: 0 2px 6px rgba(0,0,0,0.04);
            transition: transform 0.2s ease, box-shadow 0.2s ease;
        }}
        .card:hover {{
            transform: translateY(-4px);
            box-shadow: 0 12px 20px rgba(0,0,0,0.08);
        }}
        .card-img-wrap {{
            position: relative;
            background: #f5f5f4;
            height: 200px;
        }}
        .card-img {{
            width: 100%;
            height: 100%;
            object-fit: cover;
        }}
        .badge {{
            position: absolute;
            top: 12px;
            left: 12px;
            background: var(--red);
            color: #ffffff;
            font-weight: 700;
            font-size: 0.85rem;
            padding: 4px 10px;
            border-radius: 999px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        }}
        .card-body {{
            padding: 1.25rem;
            display: flex;
            flex-direction: column;
            flex-grow: 1;
        }}
        .shop-name {{
            font-size: 0.75rem;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: var(--muted);
            margin-bottom: 0.35rem;
            font-weight: 600;
        }}
        .product-title {{
            font-size: 1.15rem;
            font-weight: 700;
            color: var(--text);
            margin-bottom: 1.25rem;
            line-height: 1.35;
        }}
        .card-footer {{
            margin-top: auto;
        }}
        .price-box {{
            display: flex;
            align-items: baseline;
            gap: 0.65rem;
            margin-bottom: 1rem;
        }}
        .price-new {{
            font-size: 1.6rem;
            font-weight: 800;
            color: var(--accent);
        }}
        .price-old {{
            font-size: 0.95rem;
            color: var(--muted);
            text-decoration: line-through;
        }}
        .btn {{
            display: block;
            width: 100%;
            text-align: center;
            background: var(--accent);
            color: #ffffff;
            text-decoration: none;
            font-weight: 600;
            padding: 0.75rem 1rem;
            border-radius: 10px;
            transition: background 0.15s ease;
        }}
        .btn:hover {{
            background: var(--accent-hover);
        }}
        footer {{
            background: #1c1917;
            color: #a8a29e;
            text-align: center;
            padding: 2rem 1.5rem;
            font-size: 0.85rem;
            margin-top: 3rem;
        }}
        footer p + p {{
            margin-top: 0.5rem;
            font-size: 0.75rem;
            color: #78716c;
        }}
    </style>
</head>
<body>
    <header>
        <div class="container">
            <h1>☕ Kávovary v akcii</h1>
            <p class="subtitle">Denne aktualizovaný prehľad reálnych zliav na kávovary a výberovú kávu zo slovenských e-shopov.</p>
            <p class="updated">Posledná automatická aktualizácia cien: {dnes}</p>
        </div>
    </header>

    <main class="container">
        <div class="grid">
            {karty_html}
        </div>
    </main>

    <footer>
        <div class="container">
            <p>© 2026 kavovaryvakcii.sk – Automatický porovnávač akciových ponúk kávy a kávovarov.</p>
            <p>Upozornenie: Stránka obsahuje partnerské (affiliate) odkazy. Pri nákupe cez tieto odkazy môžeme získať províziu bez navýšenia ceny pre vás.</p>
        </div>
    </footer>
</body>
</html>
"""

with open("public/index.html", "w", encoding="utf-8") as f:
    f.write(html)

print("Stranka bola uspesne vygenerovana.")
