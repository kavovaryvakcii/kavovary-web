# Google Tabuľka so štatistikou (prechody do obchodov, predaje)

Web je statický a nemá vlastný server. Kliknutia na „Do obchodu“ preto ukladá malý program, **Google Apps Script**, do vašej **Google Tabuľky**. Je to zadarmo a stačí naň bežný Google účet.

- **Čo sa ukladá:** čas, ID produktu, obchod, názov produktu, cena, zľava, stránka, z ktorej návštevník klikol, a kategória.
- **Čo sa neukladá:** IP adresa ani cookies. E-mail len vtedy, keď ho návštevník sám napíše do spätnej väzby. Pri prechodoch si web v prehliadači návštevníka nič neukladá (čo ukladá porovnávač a hodnotenia, je na stránke Cookies).
- **Ako sa to prejaví na webe:** pri každej obnove webu (každé 3 hodiny) si web stiahne súhrn. Pri produkte s aspoň 3 prechodmi za 30 dní ukáže „🔥 N× do obchodu“.

Celé nastavenie trvá asi 10 minút. Postupujte krok za krokom.

---

## Krok 1: Vytvorte tabuľku

1. Na počítači otvorte prehliadač (Chrome, Edge…) a choďte na **https://sheets.google.com**.
2. Ak nie ste prihlásený, prihláste sa Google účtom, pod ktorým má štatistika byť (napr. účet firmy).
3. Kliknite na veľké biele políčko s farebným **+** (nápis „Prázdna tabuľka“ alebo „Blank spreadsheet“). Otvorí sa nová prázdna tabuľka.
4. Vľavo hore kliknite na názov „Tabuľka bez názvu“ a prepíšte ho na **kavovaryvakcii – štatistika**. Potvrďte klávesom Enter.

## Krok 2: Otvorte editor skriptu

1. V hornom menu tabuľky kliknite na **Rozšírenia** (anglicky „Extensions“).
2. V rozbalenom menu kliknite na **Apps Script**.
3. Otvorí sa nová karta prehliadača s editorom. Vľavo je zoznam súborov s jedným súborom **Kód.gs** (alebo „Code.gs“). V strede je text `function myFunction() { }`.

## Krok 3: Vložte prvý súbor (Code.gs)

1. V novej karte otvorte túto adresu:
   **https://github.com/kavovaryvakcii/kavovary-web/blob/uat/tools/apps-script/Code.gs**
2. Vpravo nad textom súboru je ikona **dvoch prekrývajúcich sa obdĺžnikov** (po prejdení myšou sa ukáže „Copy raw file“). Kliknite na ňu. Celý súbor sa skopíruje.
3. Prepnite sa späť na kartu s editorom Apps Script.
4. Kliknite do textu v strede. Stlačte **Ctrl + A** (na Macu Cmd + A), čím označíte všetko, a potom **Delete**. Editor je prázdny.
5. Stlačte **Ctrl + V** (na Macu Cmd + V), čím vložíte skopírovaný text.
6. Uložte stlačením **Ctrl + S** alebo kliknutím na ikonu diskety nad textom.

## Krok 4: Pridajte druhý súbor (Logic.gs)

1. Vľavo vedľa nápisu **Súbory** kliknite na **+**.
2. Vyberte **Skript**.
3. Vznikne nový súbor a hneď môžete písať jeho názov. Napíšte **Logic** (bez „.gs“, doplní sa sám) a stlačte Enter.
4. V novej karte otvorte:
   **https://github.com/kavovaryvakcii/kavovary-web/blob/uat/tools/apps-script/Logic.gs**
   a znova kliknite na ikonu „Copy raw file“.
5. Vráťte sa do editora. V súbore **Logic.gs** označte všetko (**Ctrl + A**), zmažte (**Delete**), vložte (**Ctrl + V**) a uložte (**Ctrl + S**).

## Krok 5: Pripravte hárky (jednorazovo)

1. Hore nad textom je lišta s tlačidlami **Spustiť** a **Ladiť**. Vedľa nich je rozbaľovací zoznam funkcií. Kliknite naň a vyberte **setup**.
   - Ak zoznam ponúka len `clickRow` a podobné, kliknite vľavo na súbor **Code.gs** (alebo **Kód.gs**) a skúste znova.
2. Kliknite na **Spustiť**.
3. Prvýkrát sa objaví okno **„Vyžaduje sa autorizácia“**. Kliknite na **Skontrolovať povolenia**.
4. Vyberte svoj Google účet.
5. Objaví sa upozornenie **„Google neoveril túto aplikáciu“**. Je to v poriadku: aplikácia je váš vlastný skript, nikto iný ho nevydal. Vľavo dole kliknite na **Rozšírené**, potom na **Prejsť na projekt Projekt bez názvu (nebezpečné)**.
6. Kliknite na **Povoliť**. Skript tým dostane prístup k vašim tabuľkám a povolenie posielať e-maily z vášho Google účtu (používa len túto tabuľku a píše len vám).
7. Dole sa otvorí „Denník vykonávania“. Keď sa v ňom objaví **Vykonávanie bolo dokončené**, je hotovo.
8. Prepnite sa na kartu s tabuľkou. Dole pribudli hárky **Prehľad**, **Prechody**, **Predaje**, **Hodnotenia**, **Spätná väzba** a **Sadzby**.

## Krok 6: Zverejnite skript ako webovú aplikáciu

1. V editore Apps Script kliknite vpravo hore na modré tlačidlo **Nasadiť** a potom na **Nové nasadenie**.
2. V okne vľavo hore kliknite na **ozubené koliesko** (pri „Vybrať typ“) a vyberte **Webová aplikácia**.
3. Vyplňte:
   - **Popis:** `web`
   - **Spustiť ako:** **Ja** (váš e-mail)
   - **Kto má prístup:** **Ktokoľvek** (anglicky „Anyone“). Musí to byť „Ktokoľvek“, nie „Ktokoľvek s účtom Google“, inak web nebude môcť zapisovať.
4. Kliknite na **Nasadiť**.
5. Objaví sa **URL webovej aplikácie**. Je to dlhá adresa, ktorá začína `https://script.google.com/macros/s/` a končí `/exec`. Kliknite na **Kopírovať**.
6. Kliknite na **Hotovo**.

## Krok 7: Vyskúšajte a pošlite mi adresu

1. Do novej karty prehliadača vložte skopírovanú adresu, ktorá končí `/exec`, a stlačte Enter. Má sa zobraziť: **Skript beží. Štatistika: pridajte ?action=stats**
   - **Pozor:** adresa v hornom paneli sa po načítaní sama zmení na dlhú adresu `https://script.googleusercontent.com/macros/echo?user_content_key=…`. Je to normálne: Google tak doručuje odpoveď. Túto zmenenú adresu **nepoužívajte**, je dočasná.
2. Kliknite do horného panela s adresou, označte všetko (**Ctrl + A**) a znova vložte **pôvodnú** adresu končiacu `/exec` (**Ctrl + V**, je stále v schránke).
3. Hneď za `/exec` pripíšte `?action=stats`, takže adresa končí `/exec?action=stats`, a stlačte Enter. Zobrazí sa text, ktorý začína `{"generatedAt":` (napr. `{"generatedAt":"2026-12-22T…","days":30,"clicks":{},"sales":{}}`).
4. Pôvodnú adresu končiacu **`/exec`** (bez `?action=stats`, nie tú s `googleusercontent`) mi pošlite do chatu. Vložím ju do `config/site.ts`.
   - Adresa nie je tajná: bude viditeľná v kóde webu, rovnako ako napríklad odkaz Dognet. Dá sa cez ňu iba zapisovať prechody a čítať súhrnné počty, nie čítať ani meniť tabuľku.

### Keď niečo nejde

- **„Sorry, the file you have requested does not exist“:** text `?action=stats` ste pripísali k dočasnej adrese `googleusercontent`. Vložte znova adresu končiacu `/exec` (bod 2).
- **Adresa `/exec` sa stratila zo schránky:** v editore Apps Script kliknite na **Nasadiť** a potom na **Spravovať nasadenia**. Vyberte nasadenie „web“ a pri **URL webovej aplikácie** kliknite na **Kopírovať**.
- **Zobrazí sa prihlásenie do Google alebo „Vyžaduje sa prístup“:** v nasadení je nastavené „Ktokoľvek s účtom Google“. Otvorte **Nasadiť** → **Spravovať nasadenia**, kliknite na **ceruzku**, zmeňte **Kto má prístup** na **Ktokoľvek**, v poli **Verzia** vyberte **Nová verzia** a kliknite na **Nasadiť**.
- **„Skript beží“ sa vôbec nezobrazí, ale ukáže sa chyba skriptu:** urobte snímku obrazovky a pošlite mi ju.

---

## Čo uvidíte v tabuľke

- **Prechody:** každé kliknutie na „Do obchodu“ je jeden riadok.
  - V rámci jednej návštevy stránky sa ten istý produkt počíta raz.
  - Ak niekto opakovane prechádza z inej stránky, počíta sa znova. Číslo preto znamená prechody, nie unikátnych ľudí.
- **Prehľad:** tabuľky prepočítava skript sám každú hodinu (ručne cez menu **Štatistika → Obnoviť prehľad** hore v tabuľke):
  - prechody za 30 dní podľa obchodu (aj s priemernou cenou);
  - prechody po dňoch;
  - 100 najžiadanejších produktov;
  - predaje a provízie podľa obchodu;
  - mesačný súhrn ostrého webu s odhadom provízie (úplne vpravo, od stĺpca S).
- **Predaje:** sem môžete vkladať predaje z Dognetu (pozri nižšie).

Riadky so stránkou `uat.kavovaryvakcii.sk/…` sú skúšobné kliky z testovacej verzie. Mesačný súhrn ich vynecháva, ostatné tabuľky nie. Pred spustením ostrého webu ich zmažte, aby sa nezapočítali.

Podozrivé riadky (napr. zjavný spam) môžete pokojne zmazať. Pri ďalšej obnove webu sa čísla prepočítajú.

## Mesačný súhrn a odhad provízie (hárok „Sadzby“)

Web zatiaľ nemá provízie. Súhrn ukazuje, koľko by približne zarobil, keby ich mal.

**Kde to je:** hárok **Prehľad**, posuňte sa vpravo na stĺpec **S**. Pre posledných 12 mesiacov vidíte prechody podľa obchodu a kategórie. Prvý riadok každého mesiaca je **Spolu**. Počíta sa len ostrý web, kliky z UAT nie. Kým nový web nie je spustený, je tam „zatiaľ žiadne“.

**Ako sa odhad počíta:** prechody × priemerná cena × podiel nákupov × provízia. Napríklad 200 prechodov × 100 € × 3 % × 5 % = 30 €.

**Čo vyplniť v hárku Sadzby:**

1. Dole v tabuľke kliknite na hárok **Sadzby**. Názvy obchodov sú pripravené.
2. Stĺpec **Provízia**: percento, ktoré platí obchod (v Dognete pri kampani). Napíšte napr. `5`, tabuľka ukáže `5,0%`.
   - Obchody zvyčajne platia z ceny **bez DPH**, web má ceny s DPH. Pri DPH 23 % preto sadzbu vydeľte číslom 1,23, napr. 5 % → `4,1`.
3. Stĺpec **Podiel nákupov**: koľko zo 100 prechodov skončí nákupom. Presné číslo zatiaľ nepoznáme, je to váš odhad. Skúste nižšiu aj vyššiu hodnotu a pozrite, ako sa výsledok zmení.
4. Stĺpec **Kategória** nechajte prázdny, sadzba potom platí pre celý obchod. Ak má kategória inú sadzbu, pridajte nový riadok s rovnakým obchodom a kategóriou **Kávovary**, **Káva**, **Ručná príprava** alebo **Príslušenstvo**.
5. Hore v menu kliknite na **Štatistika** → **Obnoviť prehľad**.

- **„chýba sadzba“** = v hárku Sadzby nie je pri obchode provízia alebo podiel nákupov.
- **„aspoň 12,5“** = súčet len tých riadkov, ktoré sadzbu majú.
- Skript hárok Sadzby iba založí. Vaše čísla nikdy nemení, ani po novom spustení **setup**.
- Nový obchod si pridajte ako nový riadok s rovnakým názvom ako v hárku Prechody.

## Hodnotenia návštevníkov (hárok „Hodnotenia“)

**Kedy sa hodnotenie ukáže na webe:** web sa obnovuje každé 3 hodiny. Hviezdičky sa zobrazia pri najbližšej obnove po odoslaní, text až keď ho zaškrtnete v stĺpci „Schválené“ a prebehne ďalšia obnova.

Na detaile každého produktu je formulár: 1 až 5 hviezdičiek a nepovinný komentár do 500 znakov. Každé odoslanie je jeden riadok v hárku **Hodnotenia**.

- **Hviezdičky** sa na webe započítajú hneď pri najbližšej obnove (do 3 hodín).
- **Komentár** sa zobrazí až po vašom schválení:
  1. Otvorte hárok **Hodnotenia**.
  2. Prečítajte text v stĺpci **E (Text)**.
  3. Ak je v poriadku, zaškrtnite políčko v stĺpci **F (Schválené)**.
  4. Komentár sa na webe objaví pri najbližšej obnove.
- **Nevhodné hodnotenie** (urážky, reklama, nezmysly) zmažte: pravým tlačidlom kliknite na číslo riadku vľavo a vyberte **Odstrániť riadok**. Pri ďalšej obnove zmizne aj z priemeru.
- Hore v hárku **Prehľad** vidíte, koľko komentárov čaká na schválenie.
- **Pri spame:** ak by roboty posielali veľa falošných hviezdičiek, napíšte mi. Zapnem, aby sa aj hviezdičky započítali až po schválení (`STARS_NEED_APPROVAL` v `Code.gs`).

Hodnotenie patrí produktu podľa kódu EAN. Rovnaký produkt v rôznych obchodoch má preto spoločné hodnotenia. Produkty bez EAN majú hodnotenia samostatne.

Na webe je pri hodnoteniach povinná poznámka, že pochádzajú od návštevníkov a nie sú overené nákupom.

## Spätná väzba k webu (hárok „Spätná väzba“)

V pätičke webu je odkaz **Ohodnoťte stránku**. Každá správa je jeden riadok: čas, prostredie, hviezdičky, text, e-mail (nepovinný), stránka a zariadenie.

- **Prostredie:** „UAT“ je testovacia verzia, „Produkcia“ ostrý web.
- **Upozornenie:** pri každej správe príde e-mail na Google účet, ktorému patrí tabuľka. Nejde cez info@, lebo Gmail správu poslanú sebe cez presmerovanie nezobrazí v doručenej pošte. Skúška: v tabuľke menu **Štatistika → Poslať skúšobný e-mail**. Ak návštevník uviedol svoj e-mail, stačí kliknúť na **Odpovedať**.
- **Týždenný súhrn:** v pondelok ráno, ak za týždeň niečo prišlo.
- **Mazanie:** správy staršie ako 24 mesiacov skript zmaže sám z tabuľky. E-mailové upozornenia vo svojej schránke mažte tiež najneskôr po 24 mesiacoch.
- **Limit:** najviac 30 správ za hodinu, ďalšie sa zahodia (ochrana pred robotmi). Google zadarmo dovolí poslať asi 100 e-mailov denne. Pri vyčerpaní sa správa uloží, len nepríde upozornenie.
- Na webe sa spätná väzba nezobrazuje.

## Skutočné predaje pri produkte (sub-ID v Dognete)

Dognet ukazuje predaje len podľa obchodov. Ak však podporuje **sub-ID**, web môže do každého odkazu pridať ID produktu. Dognet ho potom zobrazí aj pri predaji.

1. Prihláste sa do Dognetu.
2. Nájdite generátor odkazov alebo „Deeplink“ (býva v časti **Nástroje** alebo pri kampani).
3. Pozrite sa, či má generátor pole **Sub ID**, **SubID**, **data1** alebo **data2**. Vyplňte doň skúšobne napr. `test123` a vygenerujte odkaz.
4. Vygenerovaný odkaz mi pošlite. Z neho zistím presný názov parametra a zapnem ho (`DOGNET_SUBID_PARAM` v `config/site.ts`).
5. Potom pri exporte predajov z Dognetu (prehľad konverzií alebo predajov) skontrolujte, či je tam stĺpec so sub-ID (bude v ňom 12-znakový kód, napr. `8eccf38c40d3`).
6. Riadky predajov vložte do hárka **Predaje**:
   - stĺpec A: dátum;
   - stĺpec B: sub-ID;
   - stĺpec C: obchod;
   - stĺpec D: suma;
   - stĺpec E: provízia.

Keď má produkt za 30 dní aspoň 3 predaje, web namiesto prechodov ukáže „🛒 Cez nás kúpili N ľudia“.

## Keď budem skript neskôr meniť

Keď vám pošlem novú verziu `Code.gs` alebo `Logic.gs`, urobte všetky tieto kroky:

1. Otvorte tabuľku a v menu kliknite na **Rozšírenia** → **Apps Script**.
2. Vľavo kliknite na **Code.gs** (alebo **Kód.gs**). Označte všetko (**Ctrl + A**), zmažte (**Delete**), vložte novú verziu z odkazu v kroku 3 (**Ctrl + V**) a uložte (**Ctrl + S**).
3. To isté urobte so súborom **Logic.gs** (odkaz v kroku 4).
4. Hore v zozname funkcií vyberte **setup** a kliknite na **Spustiť**.
   - Ak sa objaví „Vyžaduje sa autorizácia“, povoľte ju rovnako ako v kroku 5 (Skontrolovať povolenia → účet → Rozšírené → Prejsť na… → Povoliť). Verzia so spätnou väzbou potrebuje navyše povolenie **posielať e-maily vo vašom mene**. Skript píše len vám. **Bez tohto povolenia nepokračujte krokom 5**, inak by prestalo fungovať aj počítanie prechodov a hodnotenia.
   - Počkajte na „Vykonávanie bolo dokončené“.
5. Kliknite na **Nasadiť** → **Spravovať nasadenia** → **ceruzka** (Upraviť).
6. Skontrolujte, že **Kto má prístup** je **Ktokoľvek**, nie „Ktokoľvek s účtom Google“.
7. V poli **Verzia** vyberte **Nová verzia** a kliknite na **Nasadiť**, potom na **Hotovo**.

Adresa ostáva rovnaká, takže na webe netreba nič meniť.

## Kontrola, že skript funguje pre všetkých

Web a GitHub sa na skript pýtajú **bez prihlásenia**. Preto to skúšajte v anonymnom okne:

1. V Chrome stlačte **Ctrl + Shift + N**. Otvorí sa tmavé „Inkognito“ okno, v ktorom nie ste prihlásený.
2. Vložte doň adresu skriptu končiacu `/exec`, pripíšte `?action=stats` a stlačte Enter.
3. **Správne:** zobrazí sa text, ktorý začína `{"generatedAt":`.
4. **Nesprávne:** zobrazí sa prihlásenie do Google alebo „Prístup zamietnutý“. Treba zmeniť **Kto má prístup** na **Ktokoľvek** (body 5 až 7 v predošlej časti).
