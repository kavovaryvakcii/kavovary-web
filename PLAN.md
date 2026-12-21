# Prestavba kavovaryvakcii.sk do Astro

## Kontext

Dnešný stav (vetva `main`):
- `generate.py` (492 riadkov) denne cez GitHub Actions (`.github/workflows/update.yml`, cron 05:00 UTC) stiahne 8 feedov, zaradí produkty a vloží karty do `sablona.html` → jediný `public/index.html` (~550 kariet) na GitHub Pages (`gh-pages`, CNAME `kavovaryvakcii.sk`).
- Zaradenie: `mapovanie.py` (MAPA = prefix cesty kategórie z feedu → záložka; PREPISY = výnimky podľa názvu). Typ kávovaru sa pri `"auto"` alebo `None` hádá **zo zoznamu slov** v názve (`typ_kavovaru_z_nazvu`: „kapsul“, „automatick“, „bar“…).
- Filtrovanie, značky, porovnávač sú len v JS na jednej stránke. Web má `noindex, nofollow`, žiadny sitemap, žiadne právne stránky, len jedna veta o affiliate odkazoch v pätičke.

Zistené problémy (z `gh-pages`: `kategorie.txt`, `vzorky_feedov.txt`, `index.html` k 21. 12. 2026):
- **Allegro.sk** neprináša nič: JSONL má polia `itemLink`, `imageLink`, `categoryNamePath`, ktoré parser nehľadá → prázdna URL → záznam sa zahodí ešte pred štatistikou.
- **DeLonghi.com** feed zlyháva (stiahnutie).
- **Electronic-star.sk** duplikuje produkty Klarstein (rovnaké položky, iná kategória s oddeľovačom `|`).
- **Značky**: 100 z 549 produktov je „Iné“ (prázdny `brand`), Tchibo farebné varianty sú samostatné karty.
- Typ kávovaru zo slov dáva chyby (napr. „15 bar“ → pákový aj pri automate).

Cieľ: statický Astro web s podstránkami pre kategórie, typy, značky a produkty, zaradenie **výhradne podľa kategórií z feedov**, plnohodnotné SEO, sitemap a právne stránky. Hosting ostáva GitHub Pages, build denne cez Actions, spracovanie feedov v Node/TypeScript.

## 1. Štruktúra projektu

```
/
├─ astro.config.mjs          site: https://kavovaryvakcii.sk, trailingSlash: 'always', build.format: 'directory'
├─ package.json               astro, @astrojs/sitemap, fast-xml-parser (alebo sax pre veľké feedy), undici
├─ feeds/
│  ├─ config.ts              zoznam obchodov a URL (prenesené z FEEDS v generate.py), formát, fallback URL
│  ├─ fetch.ts               sťahovanie s retry (3×, backoff), timeout, streaming pre JSONL
│  ├─ parse-xml.ts           Heureka SHOPITEM, Google <item>/g:*, Tradedoubler <product>
│  ├─ parse-jsonl.ts         Allegro (itemLink, imageLink, categoryNamePath, price.value/currency)
│  ├─ normalize.ts           jednotný záznam Product (viď nižšie)
│  ├─ categorize.ts          mapovanie cesty z feedu → uzol taxonómie
│  ├─ brands.ts              normalizácia značiek
│  ├─ dedupe.ts              EAN / item_group_id
│  ├─ archive.ts             história produktov medzi buildmi
│  └─ run.ts                 orchestrácia → src/data/products.json + reports/*.txt
├─ config/
│  ├─ taxonomy.ts            strom kategórií webu (slug, názov, popis, rodič)
│  ├─ category-map.ts        obchod → [cesta z feedu → uzol taxonómie] (náhrada MAPA)
│  ├─ overrides.ts           výnimky podľa ID produktu (náhrada PREPISY)
│  └─ brand-aliases.ts       De'Longhi/DeLonghi/De Longhi → delonghi …
├─ src/
│  ├─ layouts/Base.astro     head (SEO komponent), hlavička s banner.jpg a parou, pätička
│  ├─ components/            ProductCard, Filters, BrandFilter, Breadcrumbs, Compare, Seo, JsonLd, CookieBar
│  ├─ lib/                   formátovanie cien, slugify (bez diakritiky), výber produktov
│  ├─ pages/ …               viď bod 2
│  └─ scripts/filters.ts     klientsky filter (port JS zo sablona.html)
├─ public/                   banner.jpg, robots.txt, favicon, CNAME, .nojekyll
└─ .github/workflows/update.yml
```

`generate.py`, `mapovanie.py`, `sablona.html` sa po prechode zmažú; ich logika sa prenesie (tabuľka v bode 9).

## 2. Podstránky a URL

Všetky slugy bez diakritiky, malými písmenami, s lomkou na konci.

| URL | Obsah | Indexovať |
|---|---|---|
| `/` | top zľavy zo všetkých kategórií, rozcestník kategórií a značiek | áno |
| `/kavovary/` | všetky kávovary | áno |
| `/kavovary/automaticke/`, `/pakove/`, `/kapsulove/`, `/prekvapkavacie/`, `/ostatne/` | typy kávovarov | áno, ak ≥ 3 produkty |
| `/kava/` + `/kava/zrnkova/`, `/mleta/`, `/kapsuly/`, `/instantna/`, `/degustacne-sady/` | káva | áno, ak ≥ 3 |
| `/rucna-priprava/` + `/french-press/`, `/moka-kanvicky/`, `/drippery-a-filtre/`, `/cold-brew/` | ručná príprava | áno, ak ≥ 3 |
| `/prislusenstvo/` + `/mlynceky/`, `/napenovace-mlieka/`, `/baristicke-pomocky/`, `/cistenie-a-odvapnenie/`, `/salky-a-hrnceky/`, `/skladovanie-kavy/` | príslušenstvo | áno, ak ≥ 3 |
| `/znacky/` | zoznam značiek s počtami | áno |
| `/znacky/[znacka]/` | všetky akcie značky, sekcie podľa kategórie | áno, ak ≥ 3 produkty |
| `/kavovary/[typ]/[znacka]/` | kombinácia typ + značka (napr. `/kavovary/pakove/klarstein/`) | len ak ≥ 5 produktov, inak sa negeneruje |
| `/obchody/` a `/obchody/[obchod]/` | akcie podľa obchodu | áno |
| `/produkt/[slug]/` | detail produktu (viď bod 3) | podmienečne |
| `/o-nas/`, `/kontakt/`, `/ochrana-osobnych-udajov/`, `/cookies/`, `/affiliate-odkazy/`, `/podmienky-pouzivania/` | právne a info | áno (okrem cookies – áno, nízka priorita) |
| `/404.html` | vlastná 404 s odkazmi na kategórie | nie |

Taxonómia (`config/taxonomy.ts`) je pevný strom s 2 úrovňami. Podkategórie sa generujú cez `getStaticPaths()` z taxonómie; prázdne uzly (0 produktov) sa nevygenerujú a nezobrazia v menu.

Výpisové stránky: server-side vyrenderované karty (prvých 48 zoradených podľa zľavy) + klientsky filter/zoradenie nad všetkými produktmi danej stránky (dáta v `<script type="application/json">`). Žiadne `?page=` stránkovanie v indexe – pri > 200 produktoch stránkovanie `/kava/zrnkova/2/` s `rel=prev/next`-free kanonikou na seba.

## 3. Detail produktu `/produkt/[slug]/`

- **Slug**: `{slugify(nazov)}-{obchod-kratko}-{hash6(obchod+itemId)}`. `itemId` z feedu (`ITEM_ID`, `g:id`, `id`, Allegro `id`). Názov sa môže zmeniť, hash ostáva → pri zmene názvu sa vygeneruje presmerovacia stránka (meta refresh + canonical) zo starého slugu.
- **Obsah**: obrázok (+ alternatívne obrázky z feedu), cena, pôvodná cena, zľava, obchod, značka, kategória, parametre z feedu (`PARAM`, `ATTRIBUTES`), popis z feedu (orezaný, očistený od HTML), tlačidlo do obchodu (`rel="nofollow sponsored"`), „Ďalšie akcie v kategórii“ (6 kariet), „Iné ponuky tohto produktu“ (rovnaký EAN v iných obchodoch).
- **Varianty**: produkty s rovnakým `item_group_id` (Tchibo farby) = jedna stránka s výberom variantu; vo výpisoch jedna karta.
- **Zmiznuté produkty** (GitHub Pages nevie 410): `feeds/archive.ts` drží `archive.json` (posledný stav + dátum posledného výskytu). Archív sa na začiatku buildu stiahne z vetvy `gh-pages` (`https://kavovaryvakcii.sk/data/archive.json`) a po builde sa tam znova uloží.
  - 0–30 dní od zmiznutia: stránka ostáva, banner „Akcia skončila“, bez tlačidla do obchodu, `noindex, follow`, vyradená zo sitemapy, odkazy na podobné aktívne akcie.
  - > 30 dní: stránka sa negeneruje → 404.
- **Indexácia detailu**: `index` len ak má produkt vlastný popis z feedu ≥ 200 znakov alebo parametre; inak `noindex, follow` (tenký obsah). Canonical vždy na seba. Pri rovnakom EAN vo viacerých obchodoch canonical na ponuku s najnižšou cenou.

## 4. Spracovanie feedov (Node/TS)

Spúšťa sa `npm run feeds` pred `astro build`. Výstup: `src/data/products.json`, `src/data/meta.json` (čas, zlyhané feedy), `public/reports/kategorie.txt`, `public/reports/vzorky.txt` (reporty s `noindex` cez robots.txt `Disallow: /reports/`).

### 4.1 Jednotný záznam
```ts
type Product = {
  id: string;            // hash(obchod+itemId)
  itemId: string; groupId?: string; ean?: string;
  shop: string; name: string; url: string; affUrl: string;
  images: string[]; brandRaw: string; brandKey: string; brandName: string;
  feedCategory: string;  // pôvodná cesta, normalizovaná na " > "
  category: string; subcategory: string; // uzol taxonómie
  price: number; oldPrice: number; discount: number; currency: 'EUR';
  description?: string; params?: Record<string,string>;
};
```

### 4.2 Parsovanie
- XML cez streamovací parser (sax / `fast-xml-parser` po položkách), lebo 4Home a Tchibo feedy sú veľké. Prenesie sa logika z `generate.py`: `clean_xml` (nevalidné `&`, riadiace znaky), hľadanie polí podľa zoznamov aliasov (`najdi_text`), mena (`mena_z_textu`), dostupnosť (`availability`/`instock`), ceny (`sale_price` vs. `price`, `price_vat`, `old_price`…) a pravidlo „cena ≤ 4 € sa zahodí“.
- JSONL (Allegro): polia `name`, `itemLink`, `imageLink`, `categoryNamePath`, `price` (vnorené), `availability`, `gtin`. Toto opraví dnešný stav, keď z Allegro neprejde nič.
- Affiliate odkaz: port `make_aff_link` + `odstran_cudzi_tracking` (Dognet `chid=pHNF5Pnw`, odstránenie Tradedoubler obalu).
- DeLonghi URL z `secrets.DELONGHI_FEED_URL` (ako dnes, tokenová adresa nesmie byť v repozitári).
- Zlyhaný feed: použijú sa produkty daného obchodu z posledného úspešného archívu (max. 48 h staré), aby výpadok jedného feedu nevymazal stránky.

### 4.3 Kategórie z feedu (bez zoznamov slov)
- Zdroj kategórie podľa priority: `product_type` → `CATEGORYTEXT` → `categoryNamePath` → `categories` → `google_product_category`. Oddeľovače `>`, `|`, `/` sa normalizujú na ` > `.
- `config/category-map.ts`: pre každý obchod zoznam pravidiel `cesta-prefix → uzol taxonómie`, vyhráva najdlhší prefix (port `najdi_mapovanie`). Každý uzol je konkrétna podkategória, napr.:
  - Tchibo `Machines & Brewers > Capsule Machines` → `kavovary/kapsulove`
  - Tchibo `Roasted Coffee > Coffee Capsules` → `kava/kapsuly`
  - Klarstein `Malé spotrebiče > Kávovary > Pákové kávovary` → `kavovary/pakove`
  - Electronic-star `Domácnosť > Malé kuchynské spotrebiče > Kávovary > Kávovary s mlynčekom` → `kavovary/automaticke`
  - Coffeein `Čerstvo pražená zrnková káva > Káva na filter` → `kava/zrnkova`
- **Funkcia `typ_kavovaru_z_nazvu` sa ruší.** Ak feed dá len všeobecnú kategóriu (4Home `… > Kávovary a espressa > Kávovary`), skúsi sa druhý zdroj z toho istého záznamu (`google_product_category`, napr. `Coffee Makers & Espresso Machines`); ak ani ten neurčí typ, produkt ide do `kavovary/ostatne`. Nikdy sa neurčuje typ z názvu.
- Výnimky (`config/overrides.ts`) sú podľa `obchod + itemId`, nie podľa začiatku názvu – presnejšie a odolné voči zmene názvu. Dnešné PREPISY sa prevedú na ID pri prvom behu (report vypíše ID k názvom).
- Nenamapované cesty: produkt sa nezobrazí, cesta sa zapíše do `reports/kategorie.txt` (rovnaký formát ako dnes: obchod | cesta | počet | ukážky) a do súhrnu v logu Actions. Nová sekcia reportu „kandidáti“: cesty obsahujúce kávové kategórie z `google_product_category` (taxonómia Google, ID 736 Coffee Makers, 3988 Coffee…) – teda opäť údaj z feedu, nie zoznam slov.
- Mena ≠ EUR: produkt sa nezobrazí (ako dnes).

### 4.4 Duplicity
- Rovnaký EAN v rovnakom obchode alebo v obchodoch s tým istým predajcom (Klarstein.sk vs. Electronic-star.sk) → ponechá sa ponuka s nižšou cenou.
- Rovnaký EAN v rôznych obchodoch → samostatné ponuky, prepojené na detaile („Iné ponuky“).
- `item_group_id` → zlúčenie variantov.

### 4.5 Limity
Limit 2000 produktov na obchod ostáva (ochrana pred omylom v mapovaní). Build zlyhá (bez nasadenia), ak celkový počet produktov klesne pod 50 % predchádzajúceho behu – starý web ostane online.

## 5. Značky a filter značiek

- **Normalizácia** (`feeds/brands.ts`): kľúč = ASCII, malé písmená, len `[a-z0-9]` (port `kluc_znacky`). `config/brand-aliases.ts` doplní zlúčenia, ktoré kľúč nevyrieši, a pekný zobrazovaný názov (`delonghi` → „De'Longhi“, `coffeein` → „COFFEEIN“).
- **Chýbajúca značka**: (1) pole `brand`/`manufacturer` z feedu; (2) predvolená značka obchodu pre vlastné produkty (`MilenialCafe.sk` → Milenial Cafe, `Coffeein.sk` v kategórii káva → COFFEEIN), nastavené v `feeds/config.ts`; (3) inak „Ostatné“. Značka sa nehádá z názvu.
- **Filter na výpisoch**: zoznam značiek s počtom produktov v aktuálnom výbere (fazetový – počty sa prepočítavajú podľa ostatných filtrov), zoradený podľa počtu, „Ostatné“ na konci, viacnásobný výber (checkboxy), pri > 10 značkách „Zobraziť všetky“. Stav filtra v URL (`?znacka=tchibo,bialetti&cena=150&zoradit=zlava`) – zdieľateľné, ale tieto URL majú canonical na čistú stránku kategórie.
- **Indexovateľné značky**: statické stránky `/znacky/[znacka]/` a `/kavovary/[typ]/[znacka]/` (bod 2); v filtri sa vybraná značka zároveň zobrazí ako odkaz na tieto stránky („Všetky akcie Tchibo →“).
- Ostatné filtre z `sablona.html` ostávajú: hľadanie (normalizácia bez diakritiky), cenový limit, zoradenie, porovnávač max. 3 produktov (port JS, výber uložený v `sessionStorage`, aby prežil prechod medzi podstránkami).

## 6. SEO

- **Odstrániť** `<meta name="robots" content="noindex, nofollow">` (dnes v `sablona.html`) – až pri spustení novej verzie.
- Komponent `Seo.astro` na každej stránke: unikátny `<title>` (≤ 60 znakov, napr. „Pákové kávovary v akcii – zľavy až 45 % | Kávovary v akcii“), `meta description` s počtom akcií a najvyššou zľavou, `canonical`, `og:*` (obrázok = najväčšia zľava na stránke alebo banner), `twitter:card`, `lang="sk"`.
- **Štruktúrované dáta (JSON-LD)**: `WebSite` + `Organization` na úvode; `BreadcrumbList` všade; `ItemList` na výpisoch; na detaile `Product` s `Offer` (`price`, `priceCurrency`, `availability`, `url`, `seller` = obchod). Žiadne vymyslené `aggregateRating`/`review`.
- **Úvodné texty kategórií**: v `config/taxonomy.ts` krátky ručne napísaný text (80–150 slov) ku každej kategórii a typu – odlíši stránky od čistých výpisov. Pod výpisom krátke FAQ len tam, kde je reálny obsah.
- **Interné prelinkovanie**: hlavné menu s kategóriami, drobčeková navigácia, odkazy kategória ↔ typ ↔ značka ↔ obchod, „Súvisiace kategórie“.
- **Výkon**: statické HTML, JS len pre filter/porovnávač (ostrov, `client:idle`), obrázky z feedov s `loading="lazy"`, `width`/`height` a `decoding="async"`, prvý obrázok `fetchpriority="high"`. Banner optimalizovaný cez `astro:assets` (WebP/AVIF). CSS z `sablona.html` presunuté do globálneho štýlu bez zmeny vzhľadu.
- **Affiliate odkazy**: `rel="nofollow sponsored noopener"`, `target="_blank"`.
- **robots.txt**: `Allow: /`, `Disallow: /reports/`, `Sitemap: https://kavovaryvakcii.sk/sitemap-index.xml`.
- **Google Search Console**: overenie domény (DNS TXT), odoslanie sitemapy po spustení.

## 7. Sitemap

- `@astrojs/sitemap` s `filter`: vynechať stránky s `noindex` (zmiznuté produkty, tenké detaily, `/404`, `/reports/`), parametrické URL.
- `serialize`: `lastmod` = čas buildu pre výpisy, dátum poslednej zmeny ceny pre detail produktu (z archívu); `changefreq` daily pre výpisy.
- Automatické delenie na viac súborov (`sitemap-0.xml`…) pri > 45 000 URL; index `sitemap-index.xml`.
- Zoznam noindex stránok sa odovzdá z dátovej vrstvy (spoločná funkcia `isIndexable(page)`), aby sitemap a meta robots nikdy neboli v rozpore.

## 8. Právne a informačné stránky (SR / EÚ)

Obsah v Markdown (`src/content/legal/*.md`, content collection), jeden layout. Údaje prevádzkovateľa doplní majiteľ (meno/firma, IČO, adresa, e-mail) – v kóde ako konštanty v `config/site.ts`, v pätičke na každej stránke.

| Stránka | Obsah |
|---|---|
| `/kontakt/` | identifikácia prevádzkovateľa podľa § 4 zákona č. 22/2004 Z. z. o elektronickom obchode (meno/obchodné meno, adresa, IČO, e-mail), kontaktný e-mail |
| `/ochrana-osobnych-udajov/` | GDPR + zákon č. 18/2018 Z. z.: prevádzkovateľ, aké údaje (analytika, server logy hostingu GitHub, cookies affiliate siete po kliknutí), účel, právny základ, príjemcovia (Dognet, GitHub, prípadne analytika), prenos mimo EÚ (GitHub/USA – DPF), doba uchovania, práva dotknutej osoby, dozorný orgán (Úrad na ochranu osobných údajov SR) |
| `/cookies/` | zákon č. 452/2021 Z. z. (§ 109): zoznam cookies; web sám nastavuje len nevyhnutné; cookies tretích strán vznikajú až na stránke obchodu po kliknutí. Ak sa pridá analytika: cookie lišta so súhlasom pred spustením (alebo analytika bez cookies, napr. Plausible/Umami, potom lišta netreba) |
| `/affiliate-odkazy/` | vysvetlenie provízneho modelu (Dognet), že cena pre kupujúceho sa nemení, že web nepredáva tovar a nie je stranou kúpnej zmluvy; označenie „Reklama/partnerské odkazy“ pri tlačidlách |
| `/podmienky-pouzivania/` | ceny a dostupnosť preberané z feedov obchodov, aktualizácia raz denne, záväzná je cena v obchode; pôvodná cena a zľava sú údaje obchodu (Omnibus – smernica 2019/2161 – zodpovedá predajca); obmedzenie zodpovednosti; autorské práva k obrázkom patria obchodom/výrobcom |
| `/o-nas/` | čo web robí, ako vyberá akcie (z kategórií feedov), zoznam partnerských obchodov |

Pätička: odkazy na všetky právne stránky, rok, dátum aktualizácie dát, text o affiliate odkazoch (dnešný text sa zachová).

## 9. Prenos existujúcej logiky

| Dnes | Nové miesto |
|---|---|
| `FEEDS`, `CHID` (`generate.py`) | `feeds/config.ts` |
| `parse_price`, `clean_xml`, `najdi_text`, `text_of`, `najdi_prvok`, `mena_z_textu`, `zaznamy_xml` | `feeds/parse-xml.ts` |
| `ploche`, `vyber`, `zaznamy_jsonl` | `feeds/parse-jsonl.ts` (+ oprava Allegro polí) |
| `make_aff_link`, `odstran_cudzi_tracking` | `feeds/normalize.ts` |
| `norm_path`, `najdi_mapovanie`, MAPA | `feeds/categorize.ts`, `config/category-map.ts` (cieľ = podkategória) |
| PREPISY, `najdi_prepis` | `config/overrides.ts` (kľúč = obchod + itemId) |
| `typ_kavovaru_z_nazvu` | **zrušené** |
| `kluc_znacky`, zjednotenie značiek | `feeds/brands.ts` + `config/brand-aliases.ts` |
| report `kategorie.txt`, `vzorky_feedov.txt` | `public/reports/` |
| `sablona.html` CSS, hlavička s parou, karty | `src/layouts/Base.astro`, `src/components/ProductCard.astro` |
| `sablona.html` JS (filter, značky, porovnávač) | `src/scripts/filters.ts`, `Compare.astro` |

## 10. Build a nasadenie

`.github/workflows/update.yml`:
1. `actions/checkout@v4`, `actions/setup-node@v4` (Node 22, cache npm).
2. `npm ci`.
3. Stiahnuť `archive.json` z `https://kavovaryvakcii.sk/data/archive.json` (ak chýba, začne sa nanovo).
4. `npm run feeds` (env `DELONGHI_FEED_URL` zo secrets).
5. `npm run build` → `dist/` (obsahuje aj `data/archive.json`, `CNAME`, `.nojekyll`).
6. Kontrola: počet produktov ≥ 50 % minulého behu, inak koniec bez nasadenia.
7. `peaceiris/actions-gh-pages@v4`, `publish_dir: ./dist`, `cname: kavovaryvakcii.sk`.
Cron ostáva `0 5 * * *` + `workflow_dispatch`. Pri pushi do `main` sa spustí aj build (zmena mapovania sa prejaví hneď).

## 11. Postup (fázy)

1. **Kostra**: Astro projekt, layout a karta prenesené zo `sablona.html` 1:1, úvodná stránka z testovacieho `products.json`.
2. **Feedy**: port parsera do TS, porovnanie výstupu s dnešným `generate.py` na tých istých feedoch (počty podľa obchodu a kategórie musia sedieť, okrem opravených chýb: Allegro, duplicity).
3. **Taxonómia a mapovanie**: `taxonomy.ts`, prevod MAPA na podkategórie, doplnenie Electronic-star a Allegro, zrušenie zoznamov slov, report nenamapovaných ciest.
4. **Podstránky**: kategórie, typy, značky, obchody, detail produktu, archív zmiznutých produktov.
5. **Filter**: fazetový filter značiek, URL stav, porovnávač cez podstránky.
6. **SEO + sitemap + robots**, JSON-LD, texty kategórií.
7. **Právne stránky**, pätička, údaje prevádzkovateľa.
8. **Nasadenie**: nový workflow, odstránenie `noindex`, Search Console, zmazanie `generate.py`, `mapovanie.py`, `sablona.html`.

## 12. Overenie

- `npm run feeds` lokálne: report počtov podľa obchodu × kategórie; porovnať s posledným `kategorie.txt` z `gh-pages`. Allegro musí mať > 0 spracovaných záznamov.
- Jednotkové testy (Vitest): `categorize` (najdlhší prefix, oddeľovače `>`/`|`), `brands` (De'Longhi varianty), `parse-price`, `make_aff_link` (Tradedoubler), dedupe podľa EAN, archív (0/30/31 dní).
- `npm run build` bez chýb; `astro check` bez chýb TS.
- Playwright smoke test na `astro preview`: úvod, kategória, typ, značka, detail, právne stránky vrátia 200; filter značky zmení počet kariet; porovnávač otvorí tabuľku; affiliate odkaz obsahuje `go.dognet.com/?chid=`.
- SEO kontrola skriptom nad `dist/`: každá indexovaná stránka má unikátny `<title>`, `description`, `canonical`; žiadna URL zo sitemapy nemá `noindex`; JSON-LD prejde validáciou (schema.org validator / Rich Results Test ručne na 3 stránkach).
- Lighthouse (mobil) na úvode a kategórii: Performance ≥ 90, SEO 100, Accessibility ≥ 90.
- Po nasadení: `https://kavovaryvakcii.sk/sitemap-index.xml` dostupný, Search Console bez chýb pokrytia po prvom crawle.
