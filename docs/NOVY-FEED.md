# Ako pridať nový obchod (feed)

Tento návod je pre majiteľa webu. Programovať nemusíš: väčšinu práce spraví Claude, ty pošleš odkaz a potom na UAT skontroluješ výsledok.

---

## Krok 1: Získaj adresu feedu

1. Prihlás sa do **Dognetu** (alebo do inej affiliate siete, kde je obchod).
2. Pri kampani obchodu nájdi **produktový feed** (býva pod názvom „Feed“, „XML feed“ alebo „Produktový export“).
3. Skopíruj jeho **adresu**. Začína `https://` a zvyčajne končí na `.xml`.

> **Pozor:** ak adresa obsahuje tajný kód (napríklad `token=…` alebo `key=…`), nikam ju verejne nevkladaj. Repozitár je verejný. Povedz o tom Claudovi a uloží ju ako tajný údaj (GitHub Secret).

## Krok 2: Pošli adresu Claudovi

Napíš napríklad:

> Pridaj obchod **Názov.sk**, feed je tu: `https://…`

Claude:
- pridá obchod do súboru `feeds/config.ts` so stavom **`test`**: feed sa sťahuje a spracuje, ale produkty sa na webe **ešte nezobrazia**;
- ak môže ísť o kópiu iného obchodu (ako bol Electronic-star a Klarstein), nastaví porovnanie cien;
- otvorí pull request do vetvy `uat`. Zlúčiš ho rovnako ako doteraz: **Merge pull request** → **Confirm merge**.

## Krok 3: Pozri si, čo feed obsahuje (asi 5 minút po zlúčení)

Otvor v prehliadači tieto tri stránky:

1. **https://uat.kavovaryvakcii.sk/reports/feedy.txt**
   - nájdi riadok s novým obchodom;
   - v stĺpci „zdroj“ musí byť `fresh`. Ak je tam `failed`, feed sa nepodarilo stiahnuť a pod riadkom je dôvod. Pošli ho Claudovi.
2. **https://uat.kavovaryvakcii.sk/reports/vzorky.txt**
   - prvé 2 produkty z nového feedu. Skontroluj, či má názov, cenu a odkaz (`"name"`, `"sale"` / `"reg"`, `"url"`).
3. **https://uat.kavovaryvakcii.sk/reports/kategorie.txt**
   - v časti **SKRYTÉ KATEGÓRIE** sú všetky kategórie nového obchodu s počtom produktov a ukážkami názvov.

## Krok 4: Povedz Claudovi, čo z obchodu chceš na webe

Stačí napísať, napríklad:

> Z Názov.sk zobraz kávovary a kávu, ostatné nie.

Claude podľa `kategorie.txt` zaradí kategórie obchodu do podkategórií webu (súbor `config/category-map.ts`) a obchod prepne na **`live`**. Potom opäť otvorí pull request do `uat`.

## Krok 5: Skontroluj UAT

Po zlúčení otvor **https://uat.kavovaryvakcii.sk** a skontroluj:
- v záložkách sú produkty nového obchodu (pri karte je jeho názov);
- produkty sú v správnej podkategórii (výber hneď vedľa záložiek);
- tlačidlo do obchodu otvorí správny produkt.

Ak je niečo zle zaradené, pošli Claudovi názov produktu a kam patrí. Pridá výnimku do `config/overrides.ts`.

## Krok 6: Ostrý web

Na ostrý web `kavovaryvakcii.sk` sa nový obchod dostane spolu s ďalšími zmenami, keď UAT schváliš.

---

### Čo sa deje automaticky

- UAT sa obnovuje **každé 3 hodiny**.
- Keď feed obchodu na chvíľu nefunguje, na webe ostanú jeho produkty z posledného úspešného stiahnutia, najviac 48 hodín. V `feedy.txt` je pri obchode `previous`.
- Ak by naraz zmizla viac ako polovica produktov, web sa neaktualizuje a ostane predošlá verzia. GitHub ti o chybe pošle e-mail.

## Kontrola cookies pri obrázkoch (každý nový obchod)

Po zobrazení obchodu na UAT zopakuj kontrolu z `docs/FAZA-9-NAVOD.md`, časť 3. Ak server obchodu pri obrázkoch nastavuje cookies, pridá sa k nemu v `feeds/config.ts` nastavenie `localImages: true`. Obrázky sa potom ukladajú zmenšené na náš web.
