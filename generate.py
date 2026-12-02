import os
from datetime import datetime

os.makedirs("public", exist_ok=True)

# Zatiaľ ukážkové dáta – po schválení XML feedu v Dognete ich nahradíme živým sťahovaním
produkty = [
    {
        "nazov": "De'Longhi Magnifica S ECAM 22.112.B",
        "povodna_cena": 349.00,
        "akciova_cena": 279.00,
        "zlava": 20,
        "obrazok": "https://unsplash.com",
        "link": "#",
        "obchod": "Ukážkový e-shop"
    },
    {
        "nazov": "Výberová zrnková káva Brazília 100% Arabica 1 kg",
        "povodna_cena": 26.90,
        "akciova_cena": 18.90,
        "zlava": 30,
        "obrazok": "https://unsplash.com",
        "link": "#",
        "obchod": "Ukážková pražiareň"
    },
    {
        "nazov": "JURA E8 Piano Black (EC)",
        "povodna_cena": 1199.00,
        "akciova_cena": 999.00,
        "zlava": 17,
        "obrazok": "https://unsplash.com",
        "link": "#",
        "obchod": "Ukážkový e-shop"
    }
]

dnes = datetime.now().strftime("%d.%m.%Y")

karty_html = ""
for p in produkty:
    karty_html += f"""
    <div class="bg-white rounded-2xl shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between border border-stone-200">
        <div>
            <div class="relative mb-4">
                <span class="absolute top-2 left-2 bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">-{p['zlava']} %</span>
                <img src="{p['obrazok']}" alt="{p['nazov']}" class="w-full h-48 object-cover rounded-xl bg-stone-100">
            </div>
            <p class="text-xs text-stone-400 uppercase tracking-wider mb-1">{p['obchod']}</p>
            <h2 class="text-lg font-bold text-stone-800 leading-snug mb-3">{p['nazov']}</h2>
        </div>
        <div>
            <div class="flex items-baseline gap-2 mb-4">
                <span class="text-2xl font-extrabold text-amber-900">{p['akciova_cena']:.2f} €</span>
                <span class="text-sm text-stone-400 line-through">{p['povodna_cena']:.2f} €</span>
            </div>
            <a href="{p['link']}" target="_blank" rel="nofollow sponsored" class="block w-full text-center bg-amber-800 hover:bg-amber-900 text-white font-semibold py-2.5 px-4 rounded-xl transition">
                Pozrieť akciu v obchode →
            </a>
        </div>
    </div>
    """

html = f"""<!DOCTYPE html>
<html lang="sk">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Kávovary v akcii – Najlepšie zľavy na kávovary a zrnkovú kávu</title>
    <script src="https://tailwindcss.com"></script>
</head>
<body class="bg-stone-50 text-stone-800 font-sans">
    <header class="bg-amber-950 text-white py-10 px-4 shadow-md">
        <div class="max-w-6xl mx-auto">
            <h1 class="text-3xl md:text-4xl font-extrabold tracking-tight mb-2">☕ Kávovary v akcii</h1>
            <p class="text-amber-200 text-base md:text-lg">Denne aktualizovaný prehľad reálnych zliav na kávovary a výberovú kávu zo slovenských e-shopov.</p>
            <p class="text-xs text-amber-400 mt-3">Posledná automatická aktualizácia cien: {dnes}</p>
        </div>
    </header>

    <main class="max-w-6xl mx-auto py-10 px-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {karty_html}
        </div>
    </main>

    <footer class="bg-stone-900 text-stone-400 text-xs py-8 px-4 mt-12">
        <div class="max-w-6xl mx-auto text-center space-y-2">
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
