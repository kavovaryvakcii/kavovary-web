import os
from datetime import datetime

os.makedirs("public", exist_ok=True)

produkty = [
    {
        "nazov": "De'Longhi Magnifica S ECAM 22.112.B",
        "kategoria": "kavovary",
        "povodna_cena": 349.00,
        "akciova_cena": 279.00,
        "zlava": 20,
        "obrazok": "",
        "ikona": "☕",
        "link": "#",
        "obchod": "Ukážkový e-shop"
    },
    {
        "nazov": "Výberová zrnková káva Brazília 100% Arabica 1 kg",
        "kategoria": "kava",
        "povodna_cena": 26.90,
        "akciova_cena": 18.90,
        "zlava": 30,
        "obrazok": "",
        "ikona": "🫘",
        "link": "#",
        "obchod": "Ukážková pražiareň"
    },
    {
        "nazov": "JURA E8 Piano Black (EC)",
        "kategoria": "kavovary",
        "povodna_cena": 1199.00,
        "akciova_cena": 999.00,
        "zlava": 17,
        "obrazok": "",
        "ikona": "☕",
        "link": "#",
        "obchod": "Ukážkový e-shop"
    },
    {
        "nazov": "Espresso zmes Taliansko – tmavé praženie 1 kg",
        "kategoria": "kava",
        "povodna_cena": 22.50,
        "akciova_cena": 15.90,
        "zlava": 29,
        "obrazok": "",
        "ikona": "🫘",
        "link": "#",
        "obchod": "Ukážková pražiareň"
    }
]

dnes = datetime.now().strftime("%d.%m.%Y")

karty_html = ""
for p in produkty:
    if p["obrazok"]:
        media_html = f'<img src="{p["obrazok"]}" alt="{p["nazov"]}" class="card-img">'
    else:
        media_html = f'<div class="placeholder-icon">{p.get("ikona", "☕")}</div>'

    karty_html += f"""
    <article class="card" 
             data-name="{p['nazov'].lower()}" 
             data-category="{p['kategoria']}" 
             data-price="{p['akciova_cena']}" 
             data-discount="{p['zlava']}">
        <div class="card-img-wrap">
            <span class="badge">-{p['zlava']} %</span>
            {media_html}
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
            padding: 2rem 1.5rem;
        }}
        .controls {{
            background: #ffffff;
            border: 1px solid var(--border);
            border-radius: 16px;
            padding: 1.25rem;
            margin-bottom: 1.5rem;
            display: flex;
            flex-wrap: wrap;
            gap: 1rem;
            align-items: center;
            justify-content: space-between;
            box-shadow: 0 2px 6px rgba(0,0,0,0.03);
        }}
        .tabs {{
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem;
        }}
        .tab-btn {{
            background: #f5f5f4;
            border: 1px solid var(--border);
            color: var(--text);
            padding: 0.55rem 1rem;
            border-radius: 999px;
            font-size: 0.9rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.15s ease;
        }}
        .tab-btn:hover {{
            background: #e7e5e4;
        }}
        .tab-btn.active {{
            background: var(--accent);
            color: #ffffff;
            border-color: var(--accent);
        }}
        .search-sort {{
            display: flex;
            flex-wrap: wrap;
            gap: 0.75rem;
            flex-grow: 1;
            justify-content: flex-end;
        }}
        .search-input, .sort-select {{
            padding: 0.6rem 1rem;
            border: 1px solid var(--border);
            border-radius: 10px;
            font-size: 0.95rem;
            font-family: inherit;
            background: #fafaf9;
            color: var(--text);
            outline: none;
        }}
        .search-input {{
            min-width: 220px;
            flex-grow: 1;
            max-width: 320px;
        }}
        .search-input:focus, .sort-select:focus {{
            border-color: var(--accent);
            background: #ffffff;
        }}
        .results-info {{
            font-size: 0.9rem;
            color: var(--muted);
            margin-bottom: 1.25rem;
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
        .placeholder-icon {{
            width: 100%;
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 4rem;
            background: #f5f5f4;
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
        .empty-state {{
            display: none;
            text-align: center;
            padding: 3rem 1rem;
            color: var(--muted);
            font-size: 1.1rem;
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
