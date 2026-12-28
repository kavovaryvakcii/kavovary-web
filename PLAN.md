# Prestavba kavovaryvakcii.sk do Astro

## Kontext

Dnešný stav (vetva `main`):
- `generate.py` (492 riadkov) denne cez GitHub Actions (`.github/workflows/update.yml`, cron 05:00 UTC) stiahne 8 feedov, zaradí produkty a vloží karty do `sablona.html` → jediný `public/index.html` (~550 kariet) na GitHub Pages (`gh-pages`, CNAME `kavovaryvakcii.sk`). Repozitár je verejný.
- Zaradenie: `mapovanie.py` (MAPA = prefix cesty kategórie z feedu → záložka; PREPISY = výnimky podľa názvu). Typ kávovaru sa pri `"auto"` alebo `None` hádá **zo zoznamu slov** v názve (`typ_kavovaru_z_nazvu`: „kapsul“, „automatick“, „bar“…).
- Filtrovanie, značky, porovnávač sú len v JS na jednej stránke. Web má `noindex, nofollow`, žiadny sitemap, žiadne právne stránky, len jedna veta o affiliate odkazoch v pätičke.

Zistené problémy (z `gh-pages`: `kategorie.txt`, `vzorky_feedov.txt`, `index.html` k 21. 12. 2026):
- **Allegro.sk** neprináša nič (parser nehľadá polia `itemLink`, `imageLink`, `categoryNamePath`). → **vyradiť**.
- **DeLonghi.com** zlyháva a je to feed pre český trh. → **vyradiť**, hľadať slovenský feed.
- **Electronic-star.sk** má v kávových kategóriách tie isté produkty ako Klarstein.sk (rovnaké názvy aj počty, obe patria do skupiny Chal-Tec; odkazy smerujú na electronic-star.sk). Či má iné ceny/akcie, sa dá overiť len stiahnutím oboch feedov – pravidlo v bode 4.4.
- **Značky**: 100 z 549 produktov je „Iné“ (prázdny `brand`), Tchibo farebné varianty sú samostatné karty.
- Typ kávovaru zo slov dáva chyby (napr. „15 bar“ → pákový aj pri automate).
- Zbierka feedov je malá (6 obchodov po vyradení) – architektúra musí počítať s pribúdaním feedov.

Cieľ: statický Astro web s podstránkami pre kategórie, typy, značky a produkty, zaradenie **výhradne podľa kategórií z feedov**, plnohodnotné SEO, sitemap a právne stránky. Vývoj a testovanie na UAT, až potom produkcia. Aktualizácia dát niekoľkokrát denne. Hosting GitHub Pages, spracovanie feedov v Node/TypeScript.

Požiadavky majiteľa:
1. Značky v roletke filtra zoradené abecedne (dnes podľa počtu produktov).
2. Detail produktu ukáže všetky e-shopy, kde sa produkt predáva, zoradené od najlacnejšieho.
3. Úspora miesta na všetkých zariadeniach (desktop aj mobil, vzhľad ostáva rovnaký na oboch): tlačidlo „Do obchodu“ vedľa ceny, menšia karta, ovládanie filtrov v tmavohnedej hlavičke.
4. Pripravená infraštruktúra na platenú inzerciu.
5. Biela „para“ v hlavičke nahradená decentnou, vlniacou sa vôňou kávy.
6. Formulár spätnej väzby: 5 hviezdičiek + text do 500 znakov.
7. Ľahké pridávanie nových feedov.
8. Vývoj na UAT, nasadenie do produkcie až po schválení.
9. Aktualizácia častejšie ako raz denne.
10. **Žiadne ďalšie poplatky** – doména a predplatné sú zaplatené; všetko v pláne musí byť zadarmo.
11. E-mailová schránka **info@kavovaryvakcii.sk** (pravdepodobne cez Websupport) – bod 14.4.
12. **Štatistika predajov pri produkte** (vzor FAVI.sk): koľko ľudí, kedy a za koľko kúpilo – Dognet dáva predaje len po obchodoch, preto pri produkte prechody do obchodu (od 3) + sub-ID v odkaze; interný prehľad v Google Tabuľke. Fáza 5C.
13. **Hodnotenie spokojnosti** pri produkte: hviezdičky + text, priemer a počet pri produkte. Fáza 5D.
14. **Spustenie v režime merania** (28. 12. 2026): ostrý web pôjde von najprv bez provízií a bez reklamy, len s meraním návštev a prechodov do obchodov. Provízie sa zapnú až po rozhodnutí majiteľa podľa čísel. Fázy 9C, 10 – 12.

### Použité služby (všetky zadarmo)
| Služba | Na čo | Prečo zadarmo |
|---|---|---|
| GitHub Pages | hosting produkcie aj UAT | verejné repozitáre |
| GitHub Actions | sťahovanie feedov, build, nasadenie | neobmedzené minúty pre verejné repozitáre |
| DNS u registrátora domény | subdoména `uat.kavovaryvakcii.sk` | záznam CNAME je súčasť zaplatenej domény |
| E-mail info@kavovaryvakcii.sk | kontakt, inzercia, upozornenia | len ak je v zaplatenom balíku Websupport, inak bezplatné presmerovanie (bod 14.4) |
| Cloudflare Web Analytics | návštevnosť (pre inzerentov), bez cookies | bezplatný účet |
| Google Apps Script + Google Tabuľky | spätná väzba | bezplatný Google účet |
| Pagefind | vyhľadávanie naprieč celým webom | open-source, beží pri builde |
| Google Search Console | indexácia, sitemap | zadarmo |

## 1. Štruktúra projektu

```
/
├─ astro.config.mjs          site z premennej SITE_URL (produkcia / UAT), trailingSlash: 'always'
├─ package.json               astro, @astrojs/sitemap, pagefind, sax (streamovacie XML), vitest, playwright
├─ feeds/
│  ├─ config.ts              zoznam obchodov: URL (aj záložné), formát, stav test/live, limit, predvolená značka
│  ├─ fetch.ts               sťahovanie s retry (3×, backoff), timeout, If-Modified-Since / ETag
│  ├─ adapters/              jeden adaptér na formát feedu (bod 4.2)
│  │  ├─ heureka.ts          <SHOPITEM> (Electronic-star, MilenialCafe…)
│  │  ├─ google.ts           <item> s g:* (Coffeein, Klarstein, 4Home, Tchibo…)
│  │  └─ tradedoubler.ts     <product> (rezerva pre ďalšie siete)
│  ├─ normalize.ts           jednotný záznam Product, affiliate odkaz
│  ├─ categorize.ts          cesta z feedu → uzol taxonómie
│  ├─ brands.ts              normalizácia značiek
│  ├─ dedupe.ts              EAN / item_group_id, kontrola duplicitných obchodov
│  ├─ match.ts               párovanie ponúk toho istého produktu v rôznych obchodoch
│  ├─ archive.ts             história produktov medzi buildmi
│  ├─ health.ts              report stavu feedov
│  └─ run.ts                 orchestrácia → src/data/*.json + public/reports/*.txt
├─ config/
│  ├─ taxonomy.ts            strom kategórií webu (slug, názov, úvodný text, rodič)
│  ├─ category-map.ts        obchod → [cesta z feedu → uzol taxonómie] (náhrada MAPA)
│  ├─ overrides.ts           výnimky podľa obchod + ID produktu (náhrada PREPISY)
│  ├─ brand-aliases.ts       De'Longhi/DeLonghi/De Longhi → delonghi …
│  ├─ ads.ts                 reklamné pozície a kampane
│  └─ site.ts                údaje prevádzkovateľa, URL formulára spätnej väzby, token analytiky
├─ tools/apps-script/*.gs          kód pre Google Apps Script
├─ src/
│  ├─ layouts/Base.astro     head (SEO), hlavička, pätička
│  ├─ components/            Header (ovládanie + vôňa), ProductCard, Filters, BrandFilter, OffersTable,
│  │                         Breadcrumbs, Compare, AdSlot, Feedback, Seo, JsonLd
│  ├─ lib/                   formátovanie cien, slugify (bez diakritiky), výber produktov, isIndexable
│  ├─ pages/ …               viď bod 2
│  └─ scripts/filters.ts     klientsky filter (port JS zo sablona.html)
├─ public/                   banner.jpg, favicon, .nojekyll (robots.txt a CNAME sa generujú podľa prostredia)
├─ tests/                    vitest + playwright
└─ .github/workflows/        uat.yml, production.yml, pr-check.yml
```

`generate.py`, `mapovanie.py`, `sablona.html` sa zmažú až pri nasadení do produkcie; ich logika sa prenesie (bod 13).

## 2. Podstránky a URL

Všetky slugy bez diakritiky, malými písmenami, s lomkou na konci.

| URL | Obsah | Indexovať |
|---|---|---|
| `/` | top zľavy zo všetkých kategórií, rozcestník kategórií a značiek | áno |
| `/kavovary/` | všetky kávovary | áno |
| `/kavovary/automaticke/`, `/pakove/`, `/kapsulove/`, `/prekvapkavacie/`, `/ostatne/` | typy kávovarov | áno, ak ≥ 3 produkty |
| `/kava/` + `/kava/zrnkova-a-mleta/`, `/kapsuly/`, `/instantna/`, `/degustacne-sady/` | káva (zrnková a mletá spolu – feedy ich spoľahlivo nerozlišujú, rozhodnutie majiteľa 22. 12.) | áno, ak ≥ 3 |
| `/rucna-priprava/` + `/french-press/`, `/moka-kanvicky/`, `/drippery-a-filtre/`, `/cold-brew/`, `/ostatne/` | ručná príprava | áno, ak ≥ 3 |
| `/prislusenstvo/` + `/mlynceky/`, `/napenovace-mlieka/`, `/baristicke-pomocky/`, `/cistenie-a-odvapnenie/`, `/salky-a-hrnceky/`, `/skladovanie-kavy/`, `/ostatne/` | príslušenstvo | áno, ak ≥ 3 |
| `/znacky/` | zoznam značiek (abecedne) s počtami | áno |
| `/znacky/[znacka]/` | všetky akcie značky, sekcie podľa kategórie | áno, ak ≥ 3 produkty |
| `/kavovary/[typ]/[znacka]/` | kombinácia typ + značka (napr. `/kavovary/pakove/klarstein/`) | len ak ≥ 5 produktov, inak sa negeneruje |
| `/obchody/` a `/obchody/[obchod]/` | akcie podľa obchodu | áno |
| `/produkt/[slug]/` | detail produktu (bod 3) | podmienečne |
| `/o-nas/`, `/kontakt/`, `/ochrana-osobnych-udajov/`, `/cookies/`, `/affiliate-odkazy/`, `/podmienky-pouzivania/` | právne a info | áno |
| `/inzercia/` | ponuka reklamy pre inzerentov (bod 11) | áno |
| `/spatna-vazba/` | formulár spätnej väzby (bod 12); ten istý formulár aj ako okno z pätičky | nie |
| `/404.html` | vlastná 404 s odkazmi na kategórie | nie |

Taxonómia (`config/taxonomy.ts`) je pevný strom s 2 úrovňami; nové podkategórie sa pridávajú tam, keď ich prinesú nové feedy. Stránky sa generujú cez `getStaticPaths()`; prázdne uzly sa nevygenerujú a nezobrazia v menu.

**Stav po fáze 5A:** výpisy majú zatiaľ všetky produkty na jednej stránke (najviac ~310 kariet v Káve) s rovnakým filtrom ako úvod; stránkovanie a načítanie dát pre filter až pri použití sa zapne, keď niektorá kategória prekročí 500 produktov. Stránka kombinácie podkategória + značka existuje pre všetky záložky (nielen kávovary), od 5 produktov. Varianty majú každý vlastný detail so zoznamom ostatných variantov; vo výpisoch je jedna karta za skupinu so štítkom „+N variantov“.

Výpisové stránky (cieľový stav): server-side vyrenderované karty (48 na stránku, zoradené podľa zľavy) + klientsky filter/zoradenie nad produktmi danej stránky (dáta v `<script type="application/json">`). Pri > 48 produktoch stránkovanie `/kava/zrnkova/2/`, canonical každej stránky na seba. Pri väčšom počte produktov (> 500 v kategórii) sa dáta pre filter načítajú zo samostatného JSON súboru až pri prvom použití filtra, aby HTML ostalo malé.

Hľadanie: **Pagefind** indexuje pri builde všetky detaily produktov → pole „Hľadať“ v hlavičke hľadá v celom webe, nielen na aktuálnej stránke (dôležité pri pribúdaní feedov).

## 3. Detail produktu `/produkt/[slug]/`

- **Slug**: `{slugify(nazov)}-{obchod-kratko}-{hash6(obchod+itemId)}`. `itemId` z feedu (`ITEM_ID`, `g:id`, `id`). Pri zmene názvu ostáva hash → starý slug dostane presmerovaciu stránku (meta refresh + canonical).
- **Obsah**: obrázok (+ alternatívne obrázky z feedu), cena, pôvodná cena, zľava, obchod, značka, kategória, parametre z feedu (`PARAM`, `ATTRIBUTES`), popis z feedu (orezaný, očistený od HTML), tlačidlo „Do obchodu“ (`rel="nofollow sponsored"`), tabuľka „Kde kúpiť“, „Ďalšie akcie v kategórii“ (6 kariet).
- **Tabuľka „Kde kúpiť“** (hneď pod cenou, nad popisom): všetky e-shopy z našich feedov, ktoré predávajú ten istý produkt, zoradené podľa ceny od najlacnejšieho. Riadok: obchod, cena, pôvodná cena a zľava (ak je), dostupnosť, tlačidlo „Do obchodu“. Najlacnejší riadok zvýraznený („Najnižšia cena“).
  - Párovanie (`feeds/match.ts`) len z údajov feedu: (1) zhodný EAN/GTIN; (2) ak EAN chýba, zhodná značka (kľúč) + kód výrobcu (`PRODUCTNO`, `mpn`). Podľa podobnosti názvu sa nepáruje (riziko zlých zhôd).
  - Ukladajú sa všetky produkty zo zmapovaných kategórií na sklade, nielen zľavnené – tabuľka tak ukáže aj obchody bez akcie. Výpisy „v akcii“ filtrujú `discount > 0`.
  - Ak je produkt len v jednom obchode, tabuľka sa nezobrazí.
  - Do JSON-LD ako `AggregateOffer` (`lowPrice`, `highPrice`, `offerCount`).
  - Vo výpisoch karta produktu s viacerými ponukami ukáže najnižšiu cenu a štítok „v N obchodoch“.
- **Varianty**: rovnaký `item_group_id` (Tchibo farby) = jedna stránka s výberom variantu; vo výpisoch jedna karta.
- **Zmiznuté produkty** (GitHub Pages nevie 410): `feeds/archive.ts` drží `archive.json` (posledný stav + čas posledného výskytu). Archív sa na začiatku buildu stiahne z nasadeného webu daného prostredia (`/data/archive.json`) a nasadí sa s novou verziou.
  - 0–30 dní od zmiznutia: stránka ostáva, banner „Akcia skončila“, bez tlačidla do obchodu, `noindex, follow`, mimo sitemapy, odkazy na podobné aktívne akcie.
  - > 30 dní: stránka sa negeneruje → 404.
- **Indexácia detailu**: `index` len ak má produkt popis z feedu ≥ 200 znakov alebo parametre; inak `noindex, follow`. Pri rovnakom EAN vo viacerých obchodoch canonical na ponuku s najnižšou cenou.

## 4. Spracovanie feedov (Node/TS)

Spúšťa sa `npm run feeds` pred `astro build`. Výstup: `src/data/products.live.json`, `src/data/meta.json` (čas, stav obchodov), `public/data/products.json` + `meta.json` (nasadia sa s webom a ďalší beh z nich berie zálohu), `public/reports/kategorie.txt`, `public/reports/feedy.txt` (`Disallow: /reports/` v robots.txt). Bez `products.live.json` (lokálny vývoj) web použije testovacie dáta `src/data/products.json`.

**Stav po fáze 3:** verný port `generate.py` v `feeds/` (`config`, `fetch`, `parse`, `normalize`, `categorize`, `mapping`, `build`, `previous`, `compare-sister`, `run`). Na tých istých stiahnutých feedoch dal rovnakých 551 produktov ako `generate.py` – zhodné všetky polia aj poradie, zhodný aj `kategorie.txt`. Body 4.3 (taxonómia, Google kategórie, výnimky podľa ID), 4.4 (prepojenie EAN, varianty) a 5 (aliasy, predvolené značky) sú fáza 4.

### 4.1 Jednotný záznam
```ts
type Product = {
  id: string;            // hash(obchod+itemId)
  itemId: string; groupId?: string; ean?: string; mpn?: string;
  shop: string; name: string; url: string; affUrl: string;
  images: string[]; brandRaw: string; brandKey: string; brandName: string;
  feedCategory: string;  // pôvodná cesta, normalizovaná na " > "
  category: string; subcategory: string; // uzol taxonómie
  price: number; oldPrice: number; discount: number; currency: 'EUR';
  description?: string; params?: Record<string,string>;
};
```

### 4.2 Parsovanie
- Jeden parser `feeds/parse.ts` pre všetky XML formáty (`SHOP/SHOPITEM`, `rss/channel/item`, `products/product`) – feedy majú rovnaké polia, líšia sa len názvami prvkov, čo riešia zoznamy aliasov ako v `generate.py`. Nový obchod s XML feedom = len záznam v `feeds/config.ts`. Iný formát (CSV, JSON) by dostal vlastný parser vracajúci ten istý `FeedRecord`.
- Parser `sax`; strom sa skladá len pre jednotlivé položky (80 MB feed Tchiba sa spracuje za ~2 s).
- Sťahovanie: Node `fetch`, pri odmietnutí záložne `tools/fetch_impersonate.py` (`curl_cffi`, ako prehliadač Chrome – ako dnes `generate.py`). Každá adresa najviac 3 pokusy.
- Prenesie sa logika z `generate.py`: `clean_xml` (nevalidné `&`, riadiace znaky), hľadanie polí podľa zoznamov aliasov (`najdi_text`), mena (`mena_z_textu`), dostupnosť (`availability`/`instock`), ceny (`sale_price` vs. `price`, `price_vat`, `old_price`…) a pravidlo „cena ≤ 4 € sa zahodí“.
- Affiliate odkaz: port `make_aff_link` + `odstran_cudzi_tracking` (Dognet `chid=pHNF5Pnw`, odstránenie Tradedoubler obalu). V konfigurácii obchodu sa dá nastaviť iná affiliate sieť (šablóna odkazu), ak nový feed príde mimo Dognetu.
- **Vyradené**: Allegro.sk (JSONL) a DeLonghi.com (CZ). JSONL parser a secret `DELONGHI_FEED_URL` sa neprenášajú; tajné URL feedov sa naďalej dávajú do GitHub Secrets a v `config.ts` sa odkazujú menom premennej.
- Zlyhaný feed: použijú sa produkty daného obchodu z archívu (max. 48 h staré), aby výpadok jedného feedu nevymazal stránky.

### 4.3 Kategórie z feedu (bez zoznamov slov)
**Stav po fáze 4:** taxonómia `config/taxonomy.ts`, pravidlá `config/category-map.ts`, výnimky `config/overrides.ts` (podľa ID; „Kniha “ a Lamart ostali podľa názvu), aliasy značiek `config/brand-aliases.ts`, predvolené značky obchodov v `feeds/config.ts`. Výber podkategórie je na úvodnej stránke pri každej záložke. Google kategórie sú záložné a zapínajú sa pri obchode (`googleFallback`); pre dnešné obchody sú vypnuté. Rozdelenie po podkategóriách je v `/reports/feedy.txt`.
- Zdroj kategórie podľa priority: `product_type` → `CATEGORYTEXT` → `categories` → `google_product_category`. Oddeľovače `>`, `|`, `/` sa normalizujú na ` > `.
- `config/category-map.ts`: pre každý obchod pravidlá `cesta-prefix → uzol taxonómie`, vyhráva najdlhší prefix (port `najdi_mapovanie`). Príklady:
  - Tchibo `Machines & Brewers > Capsule Machines` → `kavovary/kapsulove`
  - Tchibo `Roasted Coffee > Coffee Capsules` → `kava/kapsuly`
  - Klarstein `Malé spotrebiče > Kávovary > Pákové kávovary` → `kavovary/pakove`
  - Coffeein `Čerstvo pražená zrnková káva > Káva na filter` → `kava/zrnkova`
- Pre feedy s `google_product_category` (číselná taxonómia Google, spoločná pre všetky obchody) sa dá namapovať aj priamo ID Google kategórie (napr. 736 Coffee Makers & Espresso Machines) – nový obchod tak často nepotrebuje vlastné pravidlá.
- **Funkcia `typ_kavovaru_z_nazvu` sa ruší.** Ak feed dá len všeobecnú kategóriu (4Home `… > Kávovary a espressa > Kávovary`), skúsi sa `google_product_category` z toho istého záznamu; ak ani tá neurčí typ, produkt ide do `kavovary/ostatne`. Typ sa nikdy neurčuje z názvu.
- Výnimky (`config/overrides.ts`) podľa `obchod + itemId`. Dnešné PREPISY sa prevedú na ID pri prvom behu (report vypíše ID k názvom).
- Nenamapované cesty: produkt sa nezobrazí, cesta ide do `reports/kategorie.txt` (obchod | cesta | počet | ukážky) a do súhrnu behu v Actions.
- Mena ≠ EUR: produkt sa nezobrazí.

### 4.4 Duplicity a Electronic-star.sk
- Rovnaký EAN v rôznych obchodoch → samostatné ponuky, prepojené v tabuľke „Kde kúpiť“.
- `item_group_id` → zlúčenie variantov.
- **Electronic-star.sk – VYRADENÝ (fáza 3, 22. 12. 2026):** z 2 596 produktov na sklade má 2 591 aj Klarstein.sk a 2 566 z nich (99 %) za rovnakú cenu aj zľavu; v kávových kategóriách nemal žiadne vlastné produkty.
- Pôvodný postup rozhodnutia (platí pre každý ďalší obchod, ktorý môže byť kópiou iného – v `config.ts` sa mu nastaví `compareWith`): `feeds/compare-sister.ts` porovná kávové produkty Electronic-star.sk a Klarstein.sk podľa EAN a vypíše do `reports/feedy.txt`: počet spoločných EAN, počet s rovnakou cenou, počet s rozdielnou cenou/zľavou, produkty len v jednom z obchodov.
  - Ak ≥ 90 % spoločných produktov má rovnakú cenu aj zľavu → Electronic-star.sk sa z `feeds/config.ts` **vyradí**.
  - Inak ostáva a jeho ponuky sa zobrazia ako ďalší obchod v tabuľke „Kde kúpiť“.
  - Kontrola beží pri každom behu ďalej; ak sa neskôr ceny zjednotia, report to oznámi.
- Všeobecne: pri každom novom feede report upozorní, ak sa > 80 % jeho EAN prekrýva s iným obchodom pri rovnakých cenách (sesterský obchod).

### 4.5 Limity a ochrany
- Limit produktov na obchod v konfigurácii (2000, ako v `generate.py`).
- Build sa nenasadí, ak celkový počet produktov klesne pod 50 % predchádzajúceho behu – ostane predošlá verzia.

### 4.6 Pridávanie nových feedov
Návod pre majiteľa krok za krokom: `docs/NOVY-FEED.md`.
1. Záznam v `feeds/config.ts` so `status: 'test'` (URL, prípadne formát, affiliate sieť, predvolená značka).
2. Beh v UAT: feed sa stiahne a spracuje, ale produkty sa na webe nezobrazia; do reportov sa zapíšu vzorky, zoznam kategórií s počtami a kontrola prekryvu s inými obchodmi.
3. Doplniť pravidlá do `config/category-map.ts` (alebo len ID Google kategórií), prípadne nové uzly taxonómie a aliasy značiek.
4. `status: 'live'` → po overení na UAT do produkcie.
- `reports/feedy.txt`: pre každý feed čas stiahnutia, veľkosť, počet položiek, na sklade, EUR, namapovaných, zobrazených, v akcii, chyby. Pri zlyhaní feedu dva behy po sebe sa vytvorí GitHub Issue (zadarmo cez `GITHUB_TOKEN`), aby o tom majiteľ vedel e-mailom z GitHubu.
- Zoznam obchodov a podkategórií v menu, pätičke, `/obchody/` a `/o-nas/` sa generuje z dát – nič sa nedopĺňa ručne.

## 5. Značky a filter značiek

- **Normalizácia** (`feeds/brands.ts`): kľúč = ASCII, malé písmená, len `[a-z0-9]` (port `kluc_znacky`). `config/brand-aliases.ts` doplní zlúčenia a zobrazovaný názov (`delonghi` → „De'Longhi“, `coffeein` → „COFFEEIN“).
- **Chýbajúca značka**: (1) `brand`/`manufacturer` z feedu; (2) predvolená značka obchodu pre vlastné produkty (`MilenialCafe.sk` → Milenial Cafe, `Coffeein.sk` v kategórii káva → COFFEEIN), v `feeds/config.ts`; (3) inak „Ostatné“. Značka sa nehádá z názvu.
- **Pravidlo pre všetky výberové zoznamy** (značky, typy kávovarov, podkategórie; požiadavka majiteľa): **abecedne**, „Všetky …“ vždy na začiatku, „Ostatné/Iné“ vždy na konci. Spoločná funkcia `sortOptions` v `src/lib/sort-options.ts`. Typy kávovarov (`src/lib/subtypes.ts`) sú takto zoradené od fázy 3: Všetky typy, Automatické, Kapsulové, Pákové, Prekvapkávacie, Ostatné.
- **Filter na výpisoch**: zoznam značiek zoradený **abecedne** (`localeCompare(…, 'sk')`, bez ohľadu na veľké písmená a diakritiku; dnes `rebuildBrands()` v `sablona.html` radí podľa počtu), „Ostatné“ vždy na konci, pri každej značke počet produktov v aktuálnom výbere (prepočítava sa podľa ostatných filtrov). Viacnásobný výber (checkboxy), pri > 10 značkách vyhľadávacie pole v zozname. Stav filtra v URL (`?znacka=tchibo,bialetti&cena=150&zoradit=zlava`) – zdieľateľné, canonical na čistú stránku kategórie.
- **Indexovateľné značky**: `/znacky/[znacka]/` a `/kavovary/[typ]/[znacka]/`; pri vybranej značke vo filtri odkaz „Všetky akcie Tchibo →“.
- Ostatné filtre z `sablona.html` ostávajú: hľadanie (bez diakritiky; globálne cez Pagefind), cenový limit, zoradenie, porovnávač max. 3 produktov (výber v `sessionStorage`, prežije prechod medzi podstránkami).

## 6. SEO

- **Produkcia**: odstrániť `<meta name="robots" content="noindex, nofollow">` (dnes v `sablona.html`). **UAT**: `noindex, nofollow` na každej stránke a `robots.txt` `Disallow: /` – riadi to premenná prostredia pri builde.
- Komponent `Seo.astro`: unikátny `<title>` (≤ 60 znakov, napr. „Pákové kávovary v akcii – zľavy až 45 % | Kávovary v akcii“), `meta description` s počtom akcií a najvyššou zľavou, `canonical` (vždy na produkčnú doménu), `og:*`, `twitter:card`, `lang="sk"`.
- **JSON-LD**: `WebSite` (so `SearchAction`) + `Organization` na úvode; `BreadcrumbList` všade; `ItemList` na výpisoch; na detaile `Product` s `Offer`/`AggregateOffer`. Žiadne vymyslené hodnotenia; hodnotenia návštevníkov (5D) sa do JSON-LD (`AggregateRating`) nedávajú – nie sú overené nákupom a Google by ich mohol považovať za zavádzajúce. Stránka Podmienky používania (fáza 9) vysvetlí, ako hodnotenia vznikajú a ako sa schvaľujú; poznámku pri hodnoteniach na ňu potom prepojiť.
- **Úvodné texty kategórií**: v `config/taxonomy.ts` ručne napísaný text (80–150 slov) ku každej kategórii a typu; na mobile aj desktope zobrazené skrátene (2 riadky + „Viac“), aby nezaberali miesto nad produktmi – plný text je v HTML pre vyhľadávače.
- **Interné prelinkovanie**: menu s kategóriami, drobčeková navigácia, odkazy kategória ↔ typ ↔ značka ↔ obchod.
- **Výkon**: statické HTML, JS len pre filter/porovnávač/hľadanie, obrázky z feedov s `loading="lazy"`, `width`/`height`, `decoding="async"`, prvé obrázky `fetchpriority="high"`. Banner cez `astro:assets` (WebP/AVIF).
- **Odkazy do obchodu**: `rel="nofollow"`, so zapnutými províziami `rel="nofollow sponsored"`, `target="_blank"`.
- **robots.txt (produkcia)**: `Allow: /`, `Disallow: /reports/`, `Sitemap: https://kavovaryvakcii.sk/sitemap-index.xml`.
- **Google Search Console**: overenie domény (DNS TXT), odoslanie sitemapy po spustení produkcie.

## 7. Sitemap

- `@astrojs/sitemap` s `filter`: bez stránok s `noindex` (zmiznuté produkty, tenké detaily, `/404`, `/reports/`, `/spatna-vazba/`) a bez parametrických URL. Na UAT sa sitemap negeneruje.
- `serialize`: `lastmod` = čas poslednej zmeny obsahu stránky (zmena ceny/produktov z archívu, nie čas každého behu – pri behoch niekoľkokrát denne by inak `lastmod` stratil význam).
- Automatické delenie na viac súborov pri > 45 000 URL; index `sitemap-index.xml`.
- Spoločná funkcia `isIndexable(page)` pre sitemap aj meta robots – nikdy nie sú v rozpore.

## 8. Právne a informačné stránky (SR / EÚ)

Obsah v Markdown (`src/content/legal/*.md`), jeden layout. Údaje prevádzkovateľa doplní majiteľ (meno/firma, IČO, adresa, e-mail) do `config/site.ts`; zobrazia sa v pätičke a na `/kontakt/`.

| Stránka | Obsah |
|---|---|
| `/kontakt/` | identifikácia prevádzkovateľa podľa § 4 zákona č. 22/2004 Z. z. o elektronickom obchode (meno/obchodné meno, adresa, IČO, e-mail) |
| `/ochrana-osobnych-udajov/` | GDPR + zákon č. 18/2018 Z. z.: prevádzkovateľ, spracúvané údaje (analytika bez cookies, logy GitHub Pages, spätná väzba, cookies affiliate siete po kliknutí), účel, právny základ, príjemcovia (Dognet, GitHub, Cloudflare, Google), prenos mimo EÚ (USA – EU-US Data Privacy Framework), doba uchovania, práva dotknutej osoby, dozorný orgán (Úrad na ochranu osobných údajov SR) |
| `/cookies/` | zákon č. 452/2021 Z. z. (§ 109): web nenastavuje žiadne cookies (analytika je bez cookies, porovnávač používa `sessionStorage`, odoslané hodnotenie `localStorage`); cookies tretích strán vznikajú až na stránke obchodu po kliknutí. Pri zapnutí reklamnej siete (bod 11) sa doplní lišta so súhlasom |
| `/affiliate-odkazy/` | provízny model (Dognet), cena pre kupujúceho sa nemení, web nepredáva tovar a nie je stranou kúpnej zmluvy |
| `/podmienky-pouzivania/` | ceny a dostupnosť z feedov obchodov, aktualizácia niekoľkokrát denne, záväzná je cena v obchode; pôvodná cena a zľava sú údaje obchodu (Omnibus – smernica 2019/2161 – zodpovedá predajca); obmedzenie zodpovednosti; práva k obrázkom patria obchodom/výrobcom |
| `/o-nas/` | čo web robí, ako vyberá akcie (z kategórií feedov), zoznam partnerských obchodov (generovaný) |

Pätička: odkazy na právne stránky, „Inzercia“, „Ohodnoťte stránku“, rok, čas aktualizácie dát, text o affiliate odkazoch (dnešný text sa zachová).

## 9. Rozloženie a úspora miesta (desktop aj mobil)

Princíp: **jeden dizajn pre všetky zariadenia** – rovnaká karta, rovnaká hlavička, rovnaké ovládacie prvky v rovnakom poradí ako dnes. Na užšej obrazovke sa prvky len zalomia alebo zmenšia, nevzniká samostatná mobilná verzia.

Cieľ: viac produktov hneď po otvorení – desktop 1366×768: aspoň 2 celé rady kariet (dnes ~1); mobil 390×844: aspoň 2 celé karty (dnes takmer žiadna).

**Karta produktu** (`ProductCard.astro`) – rovnaká všade:
- Tlačidlo skrátené na **„Do obchodu“** a presunuté vpravo do riadku s cenou: `[akciová cena / pôvodná cena] …… [Do obchodu →]`.
- Riadok „Ušetríte X €“ sa zlúči do odznaku zľavy na obrázku („−25 % · −40 €“).
- Obrázok 150 px (dnes 200), názov max. 2 riadky (`line-clamp`), menšie odsadenia (padding 0,9 rem namiesto 1,25 rem), menšie písmo názvu (1 rem namiesto 1,15 rem). Výška karty ~300 px namiesto ~420 px.
- Mriežka `minmax(240px, 1fr)` (dnes 300 px) → na desktope 4–5 kariet v rade namiesto 3; na mobile 1 stĺpec rovnakej karty.
- „+ Porovnať“ ostáva v rohu obrázka, menšie.
- Klikateľná plocha tlačidiel min. 44 × 44 px (prístupnosť).

**Hlavička s ovládaním** (`Header.astro`, `Filters.astro`) – rovnaká všade:
- Ovládací panel (dnes biela `section.controls` pod hlavičkou) sa presúva do hlavičky na tmavohnedé pozadie s banner obrázkom. Hlavička sa rozšíri nadol.
- Tmavý štýl prvkov: pozadie `rgba(255,255,255,0.10)`, okraj `rgba(255,255,255,0.18)`, text krémový `#f5e6d3`, aktívna záložka jantárová `#d97706`/`#fbbf24` (nadväzuje na dnešnú farbu „Aktualizované“).
- Riadok 1: názov webu + čas aktualizácie + počet zobrazených akcií (dnešný riadok „Zobrazených akcií“ pod panelom zaniká).
- Riadok 2: záložky kategórií (na úzkej obrazovke vodorovne posúvateľné, bez zalomenia do viacerých riadkov).
- Riadok 3: hľadanie, typ, značka, cena, zoradenie (na úzkej obrazovke sa zalomia do 2 riadkov, poradie ostáva).
- Výška: desktop ~140 px (dnes hlavička + panel ~230 px), mobil ~190 px (dnes ~420 px).
- Pri posúvaní nadol ostane lepkavý pruh (`position: sticky`) so záložkami a hľadaním (~52 px); vôňa sa v ňom nezobrazuje. Rovnako na desktope aj mobile.

## 10. Animácia vône v hlavičke

Náhrada dnešných 14 bielych rozmazaných kruhov (`.steam` v `sablona.html`) za jemnú vôňu:
- 5–7 tenkých SVG kriviek (dlhá sínusovka, hrúbka 1–1,5 px, zaoblené konce), teplá krémová/karamelová `#f3d9b1`, priehľadnosť 0,15–0,35, jemné rozmazanie.
- Pohyb: krivka pomaly stúpa (12–20 s cyklus), súčasne sa vlní zo strany na stranu (`translateX` ±12–20 px, iný rytmus než stúpanie → nepravidelné vlnenie) a „rozvíja sa“ (`stroke-dashoffset`). Hore sa rozplynie, dole sa postupne objaví.
- Riedke rozmiestnenie, hustejšie okolo názvu webu.
- Len CSS + inline SVG, animuje sa `transform`, `opacity` a `stroke-dashoffset` – bez vplyvu na výkon.
- `prefers-reduced-motion: reduce` → statické krivky. V lepkavom pruhu vypnuté.
- Na UAT 2–3 varianty (hustota, farba, rýchlosť) na stránke `/_ukazka-vona/` na výber majiteľom; vybraný variant ide do produkcie, ukážková stránka sa do produkcie negeneruje.

## 11. Príprava na platenú inzerciu

Infraštruktúra je v kóde od začiatku, ale vypnutá (`enabled: false`), kým nebude inzerent. Nič z toho nič nestojí.

- **Reklamné pozície** (`config/ads.ts` + `AdSlot.astro`):
  | ID | Umiestnenie | Formát |
  |---|---|---|
  | `header-strip` | pod hlavičkou, celá šírka | 970×90 / na úzkej obrazovke 320×100 |
  | `in-grid` | vo výpise ako karta po každom N-tom produkte (napr. 12.) | rozmer karty |
  | `category-top` | nad výpisom konkrétnej kategórie/značky | 728×90 / 320×100 |
  | `product-sidebar` | detail produktu, pri tabuľke „Kde kúpiť“ | 300×250 |
  | `footer` | nad pätičkou | 728×90 / 320×100 |
- Kampaň v `config/ads.ts`: inzerent, pozícia, cieľové stránky (všetky / kategória / značka), obrázky (`public/ads/…`), cieľová URL, dátum od–do, alt text. Build vloží len aktívne kampane – žiadny externý reklamný skript, žiadne sledovanie, žiadny posun rozloženia (rozmer daný vopred, vypnutá pozícia sa nevykreslí). Keďže build beží niekoľkokrát denne, kampaň sa zapne/vypne s presnosťou na pár hodín.
- **Sponzorované produkty**: zoznam ID produktov/značiek – zobrazia sa na začiatku výpisu so štítkom „Sponzorované“.
- **Označenie**: „Reklama“ / „Sponzorované“ (zákon č. 147/2001 Z. z. o reklame, nariadenie DSA čl. 26), `rel="sponsored noopener"`.
- **Merania pre inzerentov**: Cloudflare Web Analytics bez cookies (návštevnosť stránok = zobrazenia pozícií). Kliky: cieľová URL reklamy dostane UTM parametre (`utm_source=kavovaryvakcii&utm_medium=banner&utm_campaign=<id>`), inzerent ich vidí vo svojej analytike.
- **`/inzercia/`**: pozície s rozmermi a ukážkami, návštevnosť (čísla z analytiky v `config/site.ts`), kontakt.
- **Neskôr**: Google AdSense alebo iná sieť do tých istých pozícií (režim `network` v `AdSlot`) – vtedy treba lištu so súhlasom s cookies a úpravu `/cookies/` a `/ochrana-osobnych-udajov/`.

## 12. Formulár spätnej väzby

- **Formulár** (`Feedback.astro`): 5 hviezdičiek (radio tlačidlá ako hviezdy, ovládateľné klávesnicou), text max. 500 znakov s počítadlom, nepovinný e-mail („ak chcete odpoveď“), Odoslať. Z pätičky („Ohodnoťte stránku“) ako okno a na `/spatna-vazba/`. Nevyskakuje sám.
- **Uloženie**: Google Apps Script webová aplikácia zapisuje do Google Tabuľky v účte majiteľa (zadarmo).
  - Formulár pošle `POST` na URL skriptu. Riadok: dátum a čas, hviezdičky, text, e-mail, stránka, z ktorej bol odoslaný, šírka okna (mobil/desktop). IP adresa sa neukladá.
  - **Upozornenie**: e-mail majiteľovi pri každom hodnotení („★★★★☆ – nová spätná väzba“) a týždenný súhrn (počet, priemer, posledné texty).
- **Proti spamu**: skryté pole (honeypot), minimálny čas vyplnenia 3 s, max. 1 odoslanie za 10 minút v prehliadači, skript odmietne text > 500 znakov a hodnotenie mimo 1–5.
- URL skriptu v `config/site.ts`. UAT a produkcia môžu mať samostatné hárky (parameter `env` v požiadavke).
- Kód skriptu v `tools/apps-script/` (spoločný so štatistikou, `docs/GOOGLE-TABULKA.md`) s návodom na nasadenie (tabuľka → Rozšírenia → Apps Script → vložiť → Nasadiť ako webovú aplikáciu, prístup „Ktokoľvek“).
- Po odoslaní poďakovanie vo formulári; pri chybe „Nepodarilo sa odoslať, skúste neskôr“.
- GDPR: doplniť do `/ochrana-osobnych-udajov/` (spätná väzba, nepovinný e-mail, Google ako sprostredkovateľ, uchovanie 24 mesiacov).

## 13. Prenos existujúcej logiky

| Dnes | Nové miesto |
|---|---|
| `FEEDS`, `CHID` (`generate.py`) | `feeds/config.ts` (bez Allegro a DeLonghi) |
| `parse_price`, `clean_xml`, `najdi_text`, `text_of`, `najdi_prvok`, `mena_z_textu`, `zaznamy_xml` | `feeds/adapters/*`, `feeds/normalize.ts` |
| `ploche`, `vyber`, `zaznamy_jsonl` | **zrušené** (len pre Allegro) |
| `make_aff_link`, `odstran_cudzi_tracking` | `feeds/normalize.ts` |
| `norm_path`, `najdi_mapovanie`, MAPA | `feeds/categorize.ts`, `config/category-map.ts` (cieľ = podkategória) |
| PREPISY, `najdi_prepis` | `config/overrides.ts` (kľúč = obchod + itemId) |
| `typ_kavovaru_z_nazvu` | **zrušené** |
| `kluc_znacky`, zjednotenie značiek | `feeds/brands.ts` + `config/brand-aliases.ts` |
| report `kategorie.txt`, `vzorky_feedov.txt` | `public/reports/` (+ nový `feedy.txt`) |
| `sablona.html` CSS, karty | `src/layouts/Base.astro`, `ProductCard.astro` (podľa bodu 9) |
| `sablona.html` hlavička s parou | `Header.astro` – ovládanie v hlavičke, para nahradená vôňou |
| `sablona.html` JS (filter, značky, porovnávač) | `src/scripts/filters.ts`, `Compare.astro` |

## 14. Prostredia, build a nasadenie

### 14.1 UAT a produkcia
| | UAT | Produkcia |
|---|---|---|
| Vetva v `kavovary-web` | `uat` | `main` |
| Hosting | GitHub Pages samostatného verejného repozitára `kavovaryvakcii/kavovary-web-uat` (obsahuje len vygenerovaný web) | GitHub Pages tohto repozitára (`gh-pages`), ako dnes |
| Adresa | `https://uat.kavovaryvakcii.sk` (DNS záznam CNAME u registrátora → `kavovaryvakcii.github.io`) | `https://kavovaryvakcii.sk` |
| Indexácia | `noindex` všade, `robots.txt` `Disallow: /`, bez sitemapy, banner „UAT – testovacia verzia“ | plná |
| Archív zmiznutých produktov | vlastný | vlastný |
| Spätná väzba | hárok „UAT“ | hárok „Produkcia“ |

- Prečo samostatný repozitár: jeden repozitár má na GitHub Pages len jeden web. Druhý verejný repozitár je zadarmo. Nasadenie doň cez `peaceiris/actions-gh-pages` s `external_repository` a fine-grained tokenom s právom zápisu len do `kavovary-web-uat` (secret `UAT_DEPLOY_TOKEN`; vytvára sa v GitHube klikaním, bez SSH kľúčov). Postup: `docs/UAT-NAVOD.md`.
- Vývoj: pracovné vetvy (napr. `claude/…`) → pull request do `uat` → po zlúčení sa nasadí UAT.
- **Postup do produkcie**: keď je UAT plne funkčné a schválené majiteľom (kontrolný zoznam v bode 16), pull request `uat` → `main`. Až po jeho zlúčení sa nasadí produkcia. Do `main` sa nič nepushuje priamo.
- Dovtedy beží produkcia na dnešnom `generate.py` bez zmeny.

### 14.2 Workflowy (`.github/workflows/`)
- `pr-check.yml` (každý pull request): `npm ci`, `astro check`, Vitest, build na testovacích dátach (`tests/fixtures/*.xml`), Playwright smoke test.
- `uat.yml` (push do `uat` + plán + ručné spustenie): build so `SITE_URL=https://uat.kavovaryvakcii.sk`, `ENV=uat` → nasadenie do `kavovary-web-uat`.
- `production.yml` (push do `main` + plán + ručné spustenie): build so `SITE_URL=https://kavovaryvakcii.sk`, `ENV=production` → `gh-pages`, `cname: kavovaryvakcii.sk`.
- **Plánované behy** GitHub spúšťa len podľa workflowu na predvolenej vetve `main`. Preto `uat.yml` musí byť aj v `main` (samostatný PR len s týmto súborom, produkčný web nemení); pri behu si vždy stiahne vetvu `uat`. Do tej doby sa UAT nasadzuje len pri pushi do `uat`.
- Kroky buildu: checkout → `setup-node` (Node 22, cache npm) → `npm ci` → stiahnutie `archive.json` z nasadeného webu prostredia → `npm run feeds` → kontrola počtu produktov (≥ 50 % minulého behu) → `npm run build` (vrátane Pagefind indexu) → nasadenie.
- `concurrency` skupina na prostredie – dva behy naraz sa neprekrývajú, starší sa zruší.

### 14.3 Frekvencia aktualizácie
- Plán: **každé 3 hodiny** (`cron: '17 */3 * * *'`, minúta mimo celej hodiny – GitHub plánované behy o :00 meškajú). Frekvencia je jeden riadok v workflowe; dá sa zmeniť na 2 h alebo 1 h. Pre verejný repozitár sú minúty Actions neobmedzené.
- Úspora: `fetch.ts` posiela `If-Modified-Since`/`ETag`; nezmenený feed sa nesťahuje znova (použije sa výsledok z archívu). Ak sa po spracovaní dáta nezmenili (rovnaký hash `products.json`), build a nasadenie sa preskočia – na `gh-pages` nepribúdajú zbytočné commity.
- Čas „Aktualizované“ v hlavičke = čas posledného nasadenia. Aby neostal starý pri dlhšie nezmenených dátach, nasadí sa web aspoň raz za 12 h aj bez zmeny dát.
- UAT beží v rovnakej frekvencii, aby sa overila aj záťaž a stabilita feedov pred spustením.

### 14.4 E-mail info@kavovaryvakcii.sk
- **Zriadenie** (urobí majiteľ v administrácii Websupport, kde je doména):
  1. Overiť, či balík s doménou obsahuje e-mailovú schránku bez príplatku. Ak áno, vytvoriť schránku `info@kavovaryvakcii.sk`.
  2. Ak schránka nie je v cene: nastaviť len bezplatné **presmerovanie** `info@` na existujúcu osobnú schránku (ak ho Websupport ponúka zadarmo). Odpovedať z adresy info@ sa potom dá cez Gmail „Odoslať ako“ s SMTP schránky, preto má schránka v cene prednosť. Platenú schránku nezakladať (požiadavka 10).
  3. DNS záznamy: MX podľa Websupportu, SPF (`v=spf1 include:… ~all`), DKIM (zapnúť v administrácii), DMARC (`v=DMARC1; p=none; rua=mailto:info@kavovaryvakcii.sk`) – bez nich končia odoslané e-maily v spame.
  4. Pri úprave DNS zachovať existujúce záznamy pre GitHub Pages (A/AAAA pre `kavovaryvakcii.sk`, CNAME `www`) a pridať CNAME `uat` (bod 14.1).
- **Použitie na webe** (`config/site.ts` → `email: 'info@kavovaryvakcii.sk'`):
  - `/kontakt/` a pätička (povinný údaj podľa zákona 22/2004 Z. z.), `/inzercia/` (kontakt pre inzerentov), `/ochrana-osobnych-udajov/` (kontakt pre uplatnenie práv dotknutej osoby).
  - Adresa na webe ako `mailto:` odkaz chránený pred zberačmi adries (poskladaná JavaScriptom, bez JS čitateľná podoba „info [zavináč] kavovaryvakcii.sk“).
  - Na info@ chodia upozornenia zo spätnej väzby (Apps Script `MailApp`) a týždenný súhrn; ako e-mail pre Google Search Console, Cloudflare Web Analytics a affiliate siete pri registrácii nových feedov.
  - GitHub Issues o zlyhaných feedoch chodia na e-mail GitHub účtu (dá sa v GitHube nastaviť na info@).

## 15. Postup (fázy)

Všetko sa vyvíja a overuje na UAT; produkcia sa mení až vo fáze 10 (jediná výnimka: malá úprava starého webu v 9C).

**Stav k 28. 12. 2026:** fázy 1 – 8 a oba PR fázy 9 sú hotové, 9C je v PR do `uat` a do `main`. Beží 9B (Alza, Planeo a Nay oslovené, čaká sa na odpovede).

| Fáza | Čo | Čaká na | Kto |
|---|---|---|---|
| 9B | nové obchody, najmä s automatickými kávovarmi | odpovede obchodov | majiteľ osloví, Claude pridá feed |
| 9C | režim merania (odkazy bez provízie) ✔ | zlúčenie 2 PR, výmena skriptu, odpovede k feedom | majiteľ |
| 9D | nákupné stránky | aspoň 1 obchod s automatickými kávovarmi z 9B | Claude napíše, majiteľ schváli |
| 10 | spustenie ostrého webu v režime merania | 9B, 9C, 9D | majiteľ schváli |
| 11 | meranie a vyhodnotenie | 10 | spoločne |
| 12 | zapnutie provízií alebo ukončenie | rozhodnutie z 11 | majiteľ rozhodne |

1. **Infraštruktúra UAT a e-mail**: vetva `uat`, repozitár `kavovary-web-uat`, token `UAT_DEPLOY_TOKEN`, DNS `uat.kavovaryvakcii.sk` a schránka/presmerovanie info@ s SPF/DKIM/DMARC (urobí majiteľ podľa návodu, bod 14.4), workflowy `pr-check.yml` a `uat.yml` (kým nie je Astro projekt, UAT nasadzuje zástupnú stránku `tools/uat-placeholder.html`), návod `docs/UAT-NAVOD.md`, PR s `uat.yml` do `main` kvôli plánovaným behom.
2. **Kostra**: Astro projekt, layout, karta a hlavička z `sablona.html` (vzhľad 1:1), úvod z testovacích dát. Testovacie dáta `src/data/products.json` sú vytiahnuté z dnešného `index.html` na `gh-pages` skriptom `tools/extract-fixture.mjs` (do fázy 3). Abecedné radenie značiek (požiadavka 1) je hotové už tu.
3. **Feedy** ✔: verný port `generate.py` do `feeds/`, porovnanie s `generate.py` na tých istých feedoch (zhoda 551/551), záloha zlyhaného obchodu (48 h) a poistka 50 %, reporty `feedy.txt` a `kategorie.txt`. Vyradené Allegro, DeLonghi a Electronic-star.sk (bod 4.4). Typy kávovarov abecedne (bod 5). UAT sa aktualizuje každé 3 h po zlúčení `uat.yml` do `main`.
4. **Taxonómia a mapovanie** ✔: `config/taxonomy.ts`, prevod MAPA na podkategórie, záložné mapovanie Google kategórií, výnimky podľa ID, aliasy a predvolené značky, výber podkategórie pri každej záložke, `reports/vzorky.txt`, návod `docs/NOVY-FEED.md`. Na tých istých feedoch rovnakých 551 produktov a záložiek ako vo fáze 3.
5. **Podstránky** (4 PR):
   - 5A ✔ kategórie, podkategórie, podkategória + značka, značky, obchody, detail produktu, „Kde kúpiť“ (zatiaľ 0 zhôd medzi obchodmi), varianty, rozcestník;
   - 5B ✔ archív skončených akcií (30 dní „Akcia skončila“, bez tlačidla do obchodu, noindex; presmerovanie starých adries), hľadanie v celom webe (Pagefind, /hladat/), vlastná 404;
   - 5C ✔ (čaká na adresu Google Apps Scriptu od majiteľa, docs/GOOGLE-TABULKA.md) štatistika prechodov do obchodov (Google Tabuľka + Apps Script, zadarmo), sub-ID v Dognet odkaze, číslo „🔥 N× do obchodu“ od 3 (prechody, nie unikátni ľudia: web si v prehliadači nič neukladá, preto netreba súhlas s cookies; produkt sa počíta raz za zobrazenie stránky), interný prehľad – požiadavka majiteľa (vzor FAVI.sk);
   - 5D ✔ (po vložení novej verzie skriptu majiteľom) hodnotenie spokojnosti (hviezdičky + text do 500 znakov, text po schválení majiteľom, poznámka „nie sú overené nákupom“ podľa Omnibus, bez JSON-LD AggregateRating) – požiadavka majiteľa.
6. **Rozloženie a vôňa** ✔: kompaktná karta (obrázok 125 px, „Do obchodu →“ vedľa ceny, odznak „−25 % · −40 €“), ovládanie v tmavohnedej hlavičke, lepkavý pruh so záložkami a hľadaním, vôňa (`Aroma.astro`) namiesto pary. Namerané: desktop 1366×768 8 celých kariet (hlavička 136 px), mobil 390×844 2 celé karty (hlavička 176 px). Vybraný variant vône A – Jemná (majiteľ, 22. 12.), nastavenie `AROMA_VARIANT` v `config/site.ts`. Po pripomienkach majiteľa: karta je vzdušnejšia na počítači aj mobile (obrázok 220/210 px, tenší a menší text pod ním (obchod 0,544 rem, názov 0,736 rem), odznak zľavy a úspory v dvoch bublinách, tlačidlo „Do obchodu“ 33 px s klikateľnou plochou 44 px, medzery na počítači 20 px). Po otvorení vidno na 1366×768 4 celé karty, na 390×844 1 celú kartu a začiatok druhej.
7. **Filter** ✔: panel značiek so zaškrtávacími políčkami (viac naraz, abecedne, počty podľa ostatných filtrov, hľadanie pri > 10 značkách, odkaz „Všetky akcie X →“), stav filtra v adrese (`src/lib/filter-state.ts`: `kategoria`, `typ`, `znacka`, `cena`, `zoradit`, `q`; „Späť“ ho obnoví), porovnávač max. 3 produktov cez podstránky aj z detailu (`sessionStorage`, `src/lib/compare-store.ts`, `src/scripts/compare.ts`). Canonical na čistú stránku príde vo fáze 8.
8. **SEO, sitemap, robots** ✔: `src/lib/seo.ts` (titulky ≤ 60, popisy ≤ 160, canonical na `https://kavovaryvakcii.sk`, výpisy indexovať od 3 produktov), `src/lib/indexing.ts` (detail: vlastný obsah a canonical = najlacnejšia ponuka), `Seo.astro` (og:*, favicon), JSON-LD (`src/lib/jsonld.ts`: WebSite, Organization, BreadcrumbList, ItemList, Product/AggregateOffer, bez AggregateRating), `robots.txt` a sitemap podľa prostredia (vlastné endpointy, `lastmod` z `changedAt` v archíve), texty kategórií v `config/category-texts.ts` (zbalené na 2 riadky + „Viac“), prednostné načítanie prvých 4 obrázkov, banner vo WebP. Kontrola `tests/seo-audit.mjs`: v produkčnom builde 565 indexovaných stránok = 565 adries v sitemap.
9. **Právne stránky, inzercia (vypnutá), spätná väzba, analytika** (2 PR):
   - prvý PR ✔ právne a informačné stránky (`src/pages/*.astro` namiesto Markdownu, lebo obsahujú údaje z nastavení; zoznam `src/lib/info-pages.ts` pre pätičku, sitemap aj robots), údaje prevádzkovateľa `OPERATOR` v `config/site.ts` (produkčný build bez nich skončí chybou; zákon 22/2004 vyžaduje aj telefón a orgán dozoru), reklamné pozície `config/ads.ts` + `AdSlot.astro` (vypnuté, `/inzercia/` skrytá), Cloudflare Web Analytics (`CF_ANALYTICS_TOKEN` vložený 23. 12., meria len ostrý web). Návod pre majiteľa: `docs/FAZA-9-NAVOD.md`. Kontrola reklám: `tests/ads.mjs`.
   - druhý PR ✔ (po vložení novej verzie skriptu majiteľom) formulár spätnej väzby, jeden hárok „Spätná väzba“ so stĺpcom „Prostredie“, limit odoslaní v skripte (nie v prehliadači), mazanie po 24 mesiacoch.
   - Obrázky Tchibo ✔: server Tchibo nastavuje cookies pri každom obrázku, preto sa obrázky ukladajú zmenšené na náš web (`localImages` v `feeds/config.ts`, `feeds/images.ts`). Pri každom novom obchode zopakovať kontrolu cookies.
9B. **Ďalšie feedy** (požiadavka majiteľa 23. 12.: bez väčšieho počtu obchodov web nejde von): majiteľ sa zadarmo prihlási do affiliate sietí a kampaní (Dognet – napr. Planeo; Alza vlastný program alebo CJ; CJ, eHUB, Admitad; priamo Nay, slovenské pražiarne; Datart, Mall a Okay už na Slovensku nefungujú) podľa `docs/NOVE-OBCHODY.md`. V kóde: affiliate odkazy podľa siete pri obchode (`dognet`, `ehub`, `cj`, `alza`, `feed` = odkaz z feedu) s testami, nové obchody po jednom PR podľa `docs/NOVY-FEED.md`, pri veľkých feedoch len zmapované kategórie na sklade so zľavou, stránkovanie nad 500 produktov v kategórii. Tajné adresy feedov len v GitHub Secrets.
   - Priorita (28. 12.): obchody s **automatickými kávovarmi**. Z 551 produktov na UAT je ich len 7.
   - Stav oslovených obchodov (28. 12.): Alza, Planeo a Nay – oslovené, čaká sa na odpovede. Ako náhradu nájsť aspoň 2 ďalšie obchody.
   - Každého obchodu a siete sa opýtať aj na otázky z `docs/NOVE-OBCHODY.md`, časť „Na čo sa opýtať“.
9C. **Režim merania** ✔ (web bez provízií, 1 PR do `uat` + 1 malý PR do `main`):
   - Jeden prepínač v `config/site.ts`: `MONETIZATION = 'off' | 'on'`, predvolene `'off'`. Platí pre celý web. Odkaz tvorí `src/lib/shop-link.ts` pri zostavení stránky, v dátach (`products.json`, archív) je len priama adresa.
   - Pri `'off'` vedie „Do obchodu“ **priamo na produkt v obchode** (dnešné pole `url`, bez cudzích sledovacích parametrov), na karte, v detaile, v „Kde kúpiť“, v porovnávači aj v štruktúrovaných dátach. Atribút `rel` je `nofollow` bez `sponsored`. Reklamné pozície ostanú vypnuté, aj keby bola v `config/ads.ts` aktívna kampaň.
   - Texty podľa prepínača: pätička, `/affiliate-odkazy/` (pri `'off'` sa negeneruje a nie je v pätičke ani v sitemap), `/cookies/`, `/ochrana-osobnych-udajov/`, `/podmienky-pouzivania/`, `/o-nas/`. Web nesmie tvrdiť, že má provízie, keď ich nemá, a naopak.
   - Meranie: každý prechod už zapisuje Google Tabuľka. Doplniť do hárku Prehľad mesačný súhrn len z ostrého webu (kliky z UAT sa vynechajú podľa domény v stĺpci „Stránka“): prechody podľa obchodu a kategórie a odhad provízie. Sadzby a podiel nákupov sú v samostatnom hárku, ktorý mení len majiteľ. Majiteľ vymení `Code.gs` a `Logic.gs` podľa návodu (`docs/GOOGLE-TABULKA.md`, časť „Mesačný súhrn a odhad provízie“).
   - Údaje prevádzkovateľa: `OPERATOR` dostane typ `osoba` (meno, kontakt, bez IČO a registra) a `podnikatel` (dnešné povinné polia). So zapnutými províziami musí byť `podnikatel`, inak sa ostrý web nezostaví. Ktoré údaje musí mať nezárobkový web fyzickej osoby, potvrdí majiteľ s odborníkom pred fázou 10.
   - Testy: pri `'off'` nie je v zostavenom webe (`dist/`) ani jeden odkaz na affiliate sieť a každé „Do obchodu“ smeruje na doménu obchodu; pri `'on'` platí dnešná kontrola `go.dognet.com/?chid=`. Kontroluje to `tests/links.mjs` na konci každého `npm run build`, chyba zastaví nasadenie.
   - **Dnešný ostrý web** (`generate.py`) má stále odkazy Dognet. Malý PR do `main` ich zmení na priame, aby režim bez provízií platil aj pred fázou 10. Zlúči ho majiteľ.
   - Povolenie feedov: majiteľ sa opýta Dognetu a obchodov, či sa ich feed môže zobrazovať aj bez affiliate odkazu. Najdôležitejšie je Tchibo (feed určený pre Dognet, približne polovica ponuky). Obchod, ktorý nesúhlasí, sa v režime merania nezobrazí (`status: 'test'`).
9D. **Nákupné stránky** (stránky, ktoré pomôžu vybrať; obsah pripraví Claude, majiteľ schváli každý text):
   - Prvé tri: „Automatický kávovar do 400 €“, „Pákový kávovar pre začiatočníkov“, „Automatický, pákový alebo kapsulový kávovar?“. Témy sa potvrdia podľa toho, aké produkty budú z 9B.
   - Stavba: na čo sa pozerať, 3 až 5 modelov s výhodami a nevýhodami, živá cena a „Do obchodu“ z našich dát. Skončená ponuka sa sama nahradí alebo skryje.
   - Pravda v texte: len údaje výrobcu a obchodu. Netvrdiť, že sme kávovar testovali, ak sme ho netestovali.
   - Technicky: šablóna `/poradca/…`, titulok, popis, sitemap, štruktúrované dáta ako vo fáze 8, odkazy z kategórií. Ďalšie stránky pribúdajú vo fáze 11 podľa toho, čo ľudia hľadajú v Search Console.
10. **Schválenie UAT a spustenie v režime merania** (podmienky: aspoň 3 nové veľké obchody z fázy 9B, aspoň jeden s automatickými kávovarmi; hotové 9C a 9D; `MONETIZATION = 'off'`; vyplnené údaje prevádzkovateľa; vyriešené povolenia feedov vrátane obrázkov Tchibo; zmazané skúšobné riadky v Google Tabuľke): kontrolný zoznam (bod 16) → PR `uat` → `main` → `production.yml`, odstránenie `noindex`, Search Console, zmazanie `generate.py`, `mapovanie.py`, `sablona.html`, starého `update.yml`.
11. **Meranie a vyhodnotenie** (6 až 9 mesiacov od spustenia):
   - Raz mesačne: návštevy (Cloudflare), hľadané výrazy a pozície (Search Console), prechody do obchodov (Google Tabuľka) a odhad provízie.
   - Každý mesiac 1 až 2 nové nákupné stránky a úprava tých, ktoré sú v Googli blízko prvej strany.
   - Kontrolné body: po 3 mesiacoch, či je web v Googli a rastie; po 6 mesiacoch rozhodnutie o fáze 12, alebo pokračovanie najviac do 9. mesiaca. November a december sa nehodnotia ako bežné mesiace.
12. **Zapnutie provízií, alebo ukončenie** (rozhoduje majiteľ):
   - **Zapnúť**: najprv vyriešená právna forma a údaje prevádzkovateľa, potom PR s `MONETIZATION = 'on'`, overenie odkazov každej siete a textov stránok. Reklama a `/inzercia/` až pri dostatočnej návštevnosti.
   - **Vypnúť späť**: ten istý prepínač na `'off'` a nové nasadenie. Pri každom prepnutí upraviť dátum `updated` v `src/lib/info-pages.ts`. Musí ísť kedykoľvek, bez ďalších zmien v kóde.
   - **Ukončiť**: web ostane ako nezárobkový alebo sa zavrie.

## 16. Overenie

**Automaticky (každý PR a beh):**
- Vitest: `categorize` (najdlhší prefix, oddeľovače `>`/`|`, Google ID), `brands` (De'Longhi varianty), ceny, `make_aff_link` (Tradedoubler), adaptéry na vzorkách z `tests/fixtures/`, `match` (EAN, značka + MPN), `dedupe` (sesterský obchod), archív (0/30/31 dní), abecedné radenie značiek („Ostatné“ posledné).
- `astro check` bez chýb, `npm run build` bez chýb.
- Kontrola nad `dist/`: každá indexovaná stránka má unikátny `<title>`, `description`, `canonical`; žiadna URL zo sitemapy nemá `noindex`; na UAT build má `noindex` na všetkých stránkach a žiadny sitemap.
- Playwright na `astro preview`: úvod, kategória, typ, značka, obchod, detail, právne stránky vrátia 200; filter značky zmení počet kariet; porovnávač otvorí tabuľku; odkaz „Do obchodu“ podľa `MONETIZATION` (`'off'` = priamo na doménu obchodu, nikde affiliate sieť; `'on'` = `go.dognet.com/?chid=`); reklama s testovacou kampaňou má štítok „Reklama“ a s `enabled: false` sa nevykreslí.

**Na UAT pred schválením (kontrolný zoznam pre majiteľa):**
- `reports/feedy.txt`: všetky živé feedy bez chýb, počty zodpovedajú; rozhodnutie o Electronic-star.sk zapísané.
- Úspora miesta – screenshoty desktop 1366×768 a mobil 390×844 (Playwright): desktop ≥ 2 celé rady kariet, mobil ≥ 2 celé karty; karta a hlavička vyzerajú na oboch rovnako; „Do obchodu“ v riadku s cenou.
- Detail produktu s rovnakým EAN v 2+ obchodoch: „Kde kúpiť“ zoradené od najlacnejšieho, najlacnejší zvýraznený.
- Vôňa: vybraný variant, pri `prefers-reduced-motion` statická.
- Spätná väzba: odoslanie zapíše riadok do hárku „UAT“ a príde e-mail na info@kavovaryvakcii.sk; honeypot a 501 znakov odmietnuté.
- E-mail: správa z cudzej schránky na info@ dorazí; odpoveď z info@ prejde kontrolou SPF/DKIM (napr. hlavička „Authentication-Results“ v Gmaile = pass).
- Plánované behy každé 3 h prebehli aspoň 24 h bez zlyhania; nezmenené dáta nespôsobili nové nasadenie.
- Lighthouse (mobil aj desktop) na úvode, kategórii a detaile: Performance ≥ 90, SEO 100 (okrem noindex na UAT), Accessibility ≥ 90.
- JSON-LD overené Rich Results Testom na 3 stránkach.

**Po nasadení do produkcie:**
- `https://kavovaryvakcii.sk/sitemap-index.xml` dostupný, sitemap odoslaný v Search Console, bez chýb pokrytia po prvom crawle; `uat.kavovaryvakcii.sk` sa v Google nezobrazuje.
