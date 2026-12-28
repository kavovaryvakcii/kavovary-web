# Nové obchody (fáza 9B) – návod pre majiteľa

Cieľ: pred spustením ostrého webu pridať aspoň 3 veľké obchody. Všetko je **zadarmo** – platí sa len z provízií, ktoré obchod vypláca nám.

> Podmienky sietí sa menia. Ak niečo v návode nesedí s tým, čo vidíte na obrazovke, pošlite mi snímku.

## Kde hľadať obchody

| Kde | Čo urobiť | Obchody, ktoré tam môžu byť (overiť) |
|---|---|---|
| **Dognet** (už máme účet) | Prihlásiť sa → **Kampane** → filtrovať krajinu **Slovensko** → hľadať elektro, kávu, domácnosť. Pri každej vhodnej kampani kliknúť **Prihlásiť sa do kampane**. | Planeo Elektro, ďalšie elektro a pražiarne |
| **Alza** | Na stránke Alza vyhľadať „Alza affiliate“ a prečítať podmienky pre Slovensko. Ak program beží cez sieť CJ, prihlásiť sa cez CJ. | Alza.sk |
| **CJ (Commission Junction)** | Registrácia ako *Publisher* na cj.com (zadarmo). Potom **Advertisers** → hľadať obchody. | Alza, ďalšie |
| **eHUB** | Registrácia ako *Partner* na ehub.cz (zadarmo). Potom zoznam kampaní. | kávové e-shopy, pražiarne (aj české) |
| **Admitad** | Registrácia ako *Publisher* (zadarmo). | rôzne obchody v regióne |
| **Priamo obchod** | Ak obchod nie je v žiadnej sieti, napísať mu e-mail (vzor nižšie). | Nay.sk, slovenské pražiarne |

## Stav a poradie

- **Alza, Planeo, Nay** – oslovené, čaká sa na odpoveď (stav 28. 12. 2026).
- **Neoslovovať, na Slovensku už nefungujú:** Datart (od 1. 9. 2024 súčasť Nay), Mall (od 31. 3. 2025 na Allegre), Okay (skončilo začiatkom roka 2025).
- **Náhradníci:** treba nájsť aspoň 2 ďalšie obchody, pred spustením potrebujeme 3 a niektorý z oslovených môže odmietnuť.
- Prednosť majú obchody s **automatickými kávovarmi**, tie na webe chýbajú najviac.

## Na čo sa opýtať

Web pôjde von najprv bez provízií (`PLAN.md`, fázy 9C a 10). Pri každom obchode a sieti sa preto opýtajte:

1. Môžeme zobrazovať produkty z feedu aj s **priamym odkazom na obchod, bez affiliate odkazu**?
2. Môže sa do programu prihlásiť aj **fyzická osoba – nepodnikateľ**, alebo treba IČO?
3. Zruší sa účet alebo schválená kampaň, ak nejaký čas neprinesie žiadne predaje?
4. Môžeme obrázky produktov ukladať zmenšené na našom webe?

### Obchody, ktoré už na webe sú

Prvú a štvrtú otázku treba položiť aj Dognetu a dnešným obchodom. **Najdôležitejšie je Tchibo**, jeho feed je určený pre Dognet a tvorí asi polovicu ponuky.

> Predmet: Zobrazenie ponúk z feedu bez affiliate odkazu
>
> Dobrý deň,
>
> na webe kavovaryvakcii.sk zobrazujeme ponuky z produktového feedu [názov obchodu]. Web chceme najprv spustiť bez provízií: tlačidlo „Do obchodu“ povedie priamo na produkt v obchode, bez affiliate odkazu.
>
> Prosím o potvrdenie, že feed (názvy, ceny, obrázky) môžeme takto používať, a že obrázky môžeme ukladať zmenšené na našom webe.
>
> Ďakujeme a prajeme pekný deň,
> kavovaryvakcii.sk

Odpoveď mi napíšte do chatu. Obchod, ktorý nesúhlasí, na ostrom webe v režime merania skryjem.

## Čo vyplniť pri registrácii

- **Web:** `https://kavovaryvakcii.sk`
- **Popis webu:** „Porovnávač akciových ponúk kávovarov, kávy a príslušenstva zo slovenských e-shopov. Ponuky preberáme z produktových feedov, aktualizujeme ich niekoľkokrát denne a odkazujeme priamo na produkt v obchode.“
- **Spôsob propagácie:** *porovnávač cien / obsahový web*, **bez** PPC reklamy na značku obchodu, bez e-mailingu, bez kupónov.
- **Kategórie:** elektro (kávovary), potraviny (káva), domácnosť (príslušenstvo).

## Vzor e-mailu pre obchod (z info@kavovaryvakcii.sk)

> Predmet: Spolupráca – porovnávač akcií kávovarov a kávy kavovaryvakcii.sk
>
> Dobrý deň,
>
> prevádzkujeme web kavovaryvakcii.sk, porovnávač akciových ponúk kávovarov, kávy a príslušenstva zo slovenských e-shopov. Radi by sme zaradili aj Váš obchod.
>
> Potrebovali by sme: (1) produktový XML feed (Heureka alebo Google formát) a (2) informáciu, cez akú affiliate sieť alebo program odmeňujete partnerov.
>
> Ponuky zobrazujeme s cenou, pôvodnou cenou a priamym odkazom na produkt u Vás. Nepoužívame PPC reklamu na Vašu značku ani e-mailing.
>
> Ďakujeme a prajeme pekný deň,
> kavovaryvakcii.sk

## Čo mi poslať, keď obchod schváli spoluprácu

1. **Názov obchodu a sieť** (Dognet, CJ, eHUB, Alza, priamo).
2. **Adresu feedu:**
   - ak obsahuje **token alebo heslo**, **nedávajte ju do chatu**, ale uložte ju do GitHub Secrets (rovnako ako pri doterajších feedoch, `docs/UAT-NAVOD.md`) a napíšte mi len názov secretu;
   - verejnú adresu môžete poslať rovno.
3. **Ukážku affiliate odkazu na jeden produkt** (zo stránky siete, „vytvoriť odkaz“) – podľa nej nastavím, ako sa budú odkazy tvoriť.

Každý nový obchod pridám v samostatnom PR (zlúčenie ako doteraz), aby sa dal v prípade problémov ľahko vrátiť.
