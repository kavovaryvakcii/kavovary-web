# Mapovanie kategórií z feedov na záložky webu.
# Pravidlo: (kategória z feedu alebo jej začiatok, záložka, typ kávovaru)
# Záložky: "kavovary", "kava", "prislusenstvo", "rucna"
# Typ kávovaru: "automaticky", "pakovy", "kapsulovy", "prekvapkavany" alebo "auto" (určí sa z názvu)
# Platí najdlhšie zhodujúce sa pravidlo. "*" = všetko z obchodu.
# Kategórie, ktoré tu nie sú, sa na webe NEZOBRAZIA a nájdeš ich v kategorie.txt.

MAPA = {
    "Coffeein.sk": [
        ("Čerstvo pražená zrnková káva", "kava", None),
        ("Baristické pomôcky", "prislusenstvo", None),
        ("Mlynčeky na kávu", "prislusenstvo", None),
        ("Darčekové sety a šálky", "prislusenstvo", None),
        ("Kávovary", "rucna", None),
        ("Kávovary > Hario", "prislusenstvo", None),
        ("Kávovary > Aeropress", "prislusenstvo", None),
        ("Kávovary > Chemex", "prislusenstvo", None),
    ],
    "MilenialCafe.sk": [
        ("*", "kava", None),
    ],
    "Klarstein.sk": [
        ("Malé spotrebiče > Kávovary > Pákové kávovary", "kavovary", "pakovy"),
        ("Malé spotrebiče > Kávovary > Automatické kávovary", "kavovary", "automaticky"),
        ("Malé spotrebiče > Kávovary > Kávovary na prekvapkávanú kávu", "kavovary", "prekvapkavany"),
        ("Malé spotrebiče > Kávovary > Kapsulové kávovary", "kavovary", "kapsulovy"),
        ("Malé spotrebiče > Kávovary > Príslušenstvo ku kávovarom", "prislusenstvo", None),
    ],
    "4Home.sk": [
        ("Kuchyňa a jedáleň > Kuchynské spotrebiče > Kávovary a espressa > Espressa", "kavovary", "pakovy"),
        ("Kuchyňa a jedáleň > Kuchynské spotrebiče > Kávovary a espressa > Kávovary", "kavovary", "auto"),
        ("Kuchyňa a jedáleň > Kuchynské spotrebiče > Kávovary a espressa > Príslušenstvo", "prislusenstvo", None),
        ("Kuchyňa a jedáleň > Čaje a káva > French pressy, moka kanvičky a džezvy", "rucna", None),
        ("Kuchyňa a jedáleň > Čaje a káva > Mlynčeky na kávu", "prislusenstvo", None),
    ],
    "Electronic-star.sk": [],
    "DeLonghi.com": [],
    "Allegro.sk": [],
    "Tchibo.sk": [
        ("Roasted Coffee", "kava", None),
        ("Food, Beverages & Tobacco > Beverages > Coffee", "kava", None),
        ("Machines & Brewers > Fully Automatic Coffee Machines", "kavovary", "automaticky"),
        ("Machines & Brewers > Capsule Machines", "kavovary", "kapsulovy"),
        ("Machines & Brewers > Filter Coffee Machines", "kavovary", "prekvapkavany"),
        ("Machines & Brewers > Manual Brewers", "rucna", None),
        ("Accessories > Milk Frothers", "prislusenstvo", None),
        ("Accessories > Milk Frothing Pitchers", "prislusenstvo", None),
        ("Accessories > Coffee Grinders", "prislusenstvo", None),
        ("Accessories > Coffee Scales", "prislusenstvo", None),
        ("Accessories > Espresso Accessories", "prislusenstvo", None),
        ("Accessories > Cleaning & Descaling", "prislusenstvo", None),
        ("Accessories > Coffee Storage", "prislusenstvo", None),
        ("Accessories > Coffee Tableware", "prislusenstvo", None),
    ],
}

# Výnimky pre jednotlivé produkty (keď obchod zaradí produkt do nesprávnej kategórie).
# (obchod alebo "*", "presne" alebo "zaciatok", text z názvu, záložka alebo None = skryť, typ kávovaru)
PREPISY = [
    ("4Home.sk", "zaciatok", "Lamart LT7092", "prislusenstvo", None),
    ("Coffeein.sk", "zaciatok", "Kniha ", None, None),
    ("Coffeein.sk", "zaciatok", "Darčekové balenie s kávou", "kava", None),
    ("Coffeein.sk", "presne", "Kanvička na mlieko ku káve Rhinowares (600 ml)", "prislusenstvo", None),
    ("Coffeein.sk", "presne", "Hario mlynček na kávu Skerton N", "prislusenstvo", None),
    ("Coffeein.sk", "presne", "Káva 200g Lásky", "kava", None),
]
