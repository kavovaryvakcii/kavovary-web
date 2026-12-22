# Návod: nastavenie UAT a e-mailu (fáza 1)

Tieto kroky sa nedajú urobiť z kódu, robí ich majiteľ v prehliadači. Všetko je zadarmo.

Výsledok: testovacia verzia webu na **https://uat.kavovaryvakcii.sk**, ktorá sa nasadí po každej zmene vo vetve `uat`. Produkcia (`kavovaryvakcii.sk`) sa tým nemení.

## 1. Repozitár pre UAT

1. GitHub → **New repository**.
2. Owner: `kavovaryvakcii`, názov: `kavovary-web-uat`.
3. Viditeľnosť: **Public** (GitHub Pages je pre verejné repozitáre zadarmo; obsahuje len vygenerovaný web, žiadne tajné údaje).
4. Nič nepridávať (bez README, .gitignore, licencie) → **Create repository**.

## 2. Token na nasadzovanie

Workflow v repozitári `kavovary-web` potrebuje povolenie zapisovať do `kavovary-web-uat`.

1. GitHub → vpravo hore profil → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Token name: `UAT deploy`.
3. Expiration: najdlhšia ponúknutá možnosť (alebo **No expiration**, ak je v ponuke). Pred vypršaním treba token obnoviť a zopakovať krok 3 – inak UAT prestane nasadzovať a workflow skončí chybou.
4. Repository access: **Only select repositories** → `kavovaryvakcii/kavovary-web-uat` (len tento jeden).
5. Permissions → Repository permissions → **Contents: Read and write**. Nič iné.
6. **Generate token** a skopíruj ho (zobrazí sa len raz). Nikam ho neposielaj, len vlož v kroku 3.

## 3. Uloženie tokenu do repozitára kavovary-web

1. Repozitár `kavovary-web` → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**.
2. Name: `UAT_DEPLOY_TOKEN`, Secret: vložený token → **Add secret**.

## 4. DNS vo Websupporte

Administrácia Websupport → doména `kavovaryvakcii.sk` → DNS → pridať záznam:

| Typ | Názov | Hodnota | TTL |
|---|---|---|---|
| CNAME | `uat` | `kavovaryvakcii.github.io` | 3600 |

Existujúce záznamy pre `kavovaryvakcii.sk` (A/AAAA na GitHub Pages) a `www` **nemeniť**.

**Kde je DNS?** Záznam treba pridať tam, kde doména naozaj má DNS. Zistíš to vo Websupporte → doména → Nameservery (alebo na https://dnschecker.org/ns-lookup.php):
- `ns1.websupport.sk`, `ns2…`, `ns3…` → DNS je vo Websupporte (tabuľka vyššie).
- `…ns.cloudflare.com` → DNS je v Cloudflare: záznam `uat` pridaj v Cloudflare → DNS a nastav **DNS only** (sivý mráčik), nie „Proxied“. Inak GitHub nevydá certifikát.

## 5. Overenie domény, prvé nasadenie a zapnutie UAT – krok za krokom

### Časť A – Pridanie TXT záznamu vo Websupporte (overenie domény)

Čo to je: GitHub chce dôkaz, že doména je tvoja. Dôkaz = do DNS domény vložíš text, ktorý ti GitHub dal. GitHub si ho potom prečíta.

Okno na GitHube, kde vidíš TXT záznam, **nechaj otvorené** v jednej karte prehliadača. Websupport otvor v druhej karte.

**A1.** Otvor https://admin.websupport.sk a prihlás sa.

**A2.** V zozname služieb klikni na doménu **kavovaryvakcii.sk**.

**A3.** V ľavom menu (alebo v hornej lište) domény klikni na **DNS** (môže sa volať aj „DNS záznamy“ alebo „Nastavenia DNS“).
Uvidíš tabuľku záznamov (riadky s typom A, CNAME, MX…). Medzi nimi by mal byť aj tvoj `uat` zo včera. Nič existujúce nemeň ani nemaž.

**A4.** Klikni na tlačidlo **Pridať záznam** (alebo „Nový záznam“, „+“).

**A5.** Vyplň formulár:
| Políčko | Čo zadať |
|---|---|
| Typ | **TXT** (vyber zo zoznamu) |
| Názov / Host / Name | `_github-pages-challenge-kavovaryvakcii` |
| Obsah / Hodnota / Content | kód z GitHubu – presne ten, čo vidíš v GitHub okne; bez úvodzoviek a medzier |
| TTL | nechaj predvolené (alebo 3600) |

Pozor na názov:
- GitHub ukazuje celý názov `_github-pages-challenge-kavovaryvakcii.kavovaryvakcii.sk`. Do Websupportu píš **len časť pred** `.kavovaryvakcii.sk`, teda `_github-pages-challenge-kavovaryvakcii`. Websupport doménu doplní sám.
- Na začiatku je podčiarkovník `_`, nie pomlčka.
- Najistejšie: názov aj kód **skopíruj** z GitHub okna (označ myšou → Ctrl+C → do Websupportu Ctrl+V) a pri názve zmaž koniec `.kavovaryvakcii.sk`.

**A6.** Klikni **Uložiť** / **Pridať**. Nový riadok s typom TXT sa objaví v tabuľke.

**A7.** Počkaj 10–15 minút (DNS sa šíri).

**A8.** Vráť sa do karty s GitHubom (Settings → Pages → doména `kavovaryvakcii.sk`) a klikni **Verify**.
- Zelené „Verified“ → hotovo.
- Chyba → počkaj ďalších 30 minút a skús znova. Ak ani po hodine nie, pošli snímku riadku TXT z Websupportu.

Tento krok chráni doménu, ale **UAT web nezávisí od neho** – časti B a C môžeš robiť hneď, nemusíš čakať na Verify.

---

### Časť B – Zlúčenie pull requestu (PR) na GitHube

Čo to je: moje zmeny (workflow, návod, plán) sú zatiaľ v pracovnej vetve. Zlúčením („merge“) ich presunieš do vetvy `uat`. Hneď potom GitHub sám spustí nasadenie UAT webu. Produkčný web `kavovaryvakcii.sk` sa nemení.

**B1.** Otvor https://github.com/kavovaryvakcii/kavovary-web/pull/1 (musíš byť prihlásený ako `kavovaryvakcii`).

**B2.** Hore uvidíš názov „Fáza 1: UAT nasadenie, kontrola PR a plán prestavby“ a pod ním text „… wants to merge … commits into `uat` from `claude/relaxed-ride-iautm4`“. Over, že je tam **`uat`** (nie `main`).

**B3.** Zroluj dole na koniec stránky. Uvidíš rámček s kontrolami:
- „Kontrola pull requestu / check“ – zelená fajka ✓.
- „Workers Builds: kavovary-web“ – červený krížik ✗. To je starý výsledok z Cloudflare, ktorý si odpojil. **Ignoruj ho.**
- Text typu „Some checks were not successful“ je kvôli tomu krížiku – nevadí.

**B4.** Pod kontrolami je zelené tlačidlo **Merge pull request**. Klikni naň.
(Ak je tlačidlo sivé a pri ňom šípka ▼, klikni na šípku a vyber **Create a merge commit**, potom klikni na tlačidlo.)

**B5.** Objaví sa políčko so správou a tlačidlo **Confirm merge**. Nič nemeň, klikni **Confirm merge**.

**B6.** Uvidíš fialový štítok **Merged** a text „Pull request successfully merged and closed“. Ak sa ukáže tlačidlo **Delete branch**, **neklikaj** naň – vetvu ešte používa vývoj.

---

### Časť C – Kontrola nasadenia

**C1.** Hore na stránke repozitára klikni na záložku **Actions** (alebo otvor https://github.com/kavovaryvakcii/kavovary-web/actions).

**C2.** V zozname naľavo klikni na **UAT – build a nasadenie**. Vpravo uvidíš beh s názvom posledného commitu.
- Žltý krúžok = beží (cca 1 minúta), počkaj a obnov stránku (F5).
- Zelená fajka ✓ = nasadené, pokračuj na časť D.
- Červený krížik ✗ = klikni naň, potom na „build-and-deploy“, urob snímku obrazovky a pošli ju. Najčastejšia príčina: chýba alebo je zle zadaný secret `UAT_DEPLOY_TOKEN` (kroky 2–3 návodu).

---

### Časť D – Zapnutie GitHub Pages pre UAT

**D1.** Otvor https://github.com/kavovaryvakcii/kavovary-web-uat

**D2.** Mal by si vidieť súbory `index.html`, `CNAME`, `robots.txt`, `banner.jpg`. Ak je repozitár prázdny, nasadenie neprebehlo – vráť sa na časť C.

**D3.** Hore klikni na **Settings** (ozubené koliesko, posledná záložka vpravo).

**D4.** V ľavom menu v sekcii „Code and automation“ klikni na **Pages**.

**D5.** Časť **Build and deployment**:
- **Source**: vyber **Deploy from a branch**.
- **Branch**: v prvom rozbaľovacom zozname vyber **gh-pages**, v druhom **/ (root)**.
- Klikni **Save**.

**D6.** Nižšie je časť **Custom domain**. Mala by tam už byť `uat.kavovaryvakcii.sk`. Ak je prázdna, napíš ju a klikni **Save**.
GitHub začne kontrolovať DNS. Po chvíli (obnov stránku F5) by mal ukázať zelené **DNS check successful**.

**D7.** Pod tým je políčko **Enforce HTTPS**. Kým je sivé (nedá sa zaškrtnúť), GitHub ešte vydáva certifikát – trvá to zvyčajne 15 minút, niekedy až 24 hodín. Keď sa dá zaškrtnúť, **zaškrtni ho**.

---

### Časť E – Výsledok

**E1.** Otvor https://uat.kavovaryvakcii.sk
- Keď je certifikát hotový: stránka s hnedou hlavičkou „Kávovary v akcii“, nad ňou červený pruh „UAT – testovacia verzia“, a zámok v adresnom riadku. Hotovo.
- Ak stále vidíš „Vaše pripojenie nie je súkromné“: certifikát ešte nie je vydaný (pozri D7), počkaj. Medzitým môžeš skúsiť http://uat.kavovaryvakcii.sk (bez „s“).

**E2.** Hotovo – UAT beží.

## Poznámka: Cloudflare „Workers Builds“

K repozitáru `kavovary-web` je pripojený Cloudflare projekt „Workers Builds: kavovary-web“, ktorý pri každom pushi zlyhá (červený krížik na commitoch a pull requestoch). Plán ho nepotrebuje: hosting je GitHub Pages a Cloudflare Web Analytics funguje bez Workers. Odpojenie: dash.cloudflare.com → **Workers & Pages** → `kavovary-web` → **Settings** → **Build** → **Disconnect** (alebo projekt zmazať v **Settings** → **Delete**). Cloudflare účet ani prípadné DNS v ňom sa tým nemenia.

## 6. Pravidelné nasadzovanie UAT (každé 3 hodiny)

GitHub spúšťa naplánované behy len podľa workflowov vo vetve `main`. Aby UAT bežal každé 3 hodiny (potrebné na overenie stability pred spustením), musí sa súbor `.github/workflows/uat.yml` dostať aj do `main`. Produkčný web to nemení – súbor len spúšťa nasadenie UAT. Urobí sa samostatným pull requestom do `main`, keď bude UAT nasadzovanie overené.

## 7. E-mail info@kavovaryvakcii.sk

1. Websupport → e-maily: overiť, či balík s doménou obsahuje schránku bez príplatku.
   - **Áno** → vytvoriť schránku `info@kavovaryvakcii.sk`.
   - **Nie** → nastaviť len bezplatné presmerovanie `info@` na osobnú schránku (ak ho Websupport ponúka zadarmo). Platenú schránku nezakladať.
2. DNS (ak ich Websupport nepridal sám):
   - MX podľa pokynov Websupportu.
   - SPF: TXT `@` → `v=spf1 include:<podľa Websupportu> ~all`.
   - DKIM: zapnúť v administrácii e-mailu.
   - DMARC: TXT `_dmarc` → `v=DMARC1; p=none; rua=mailto:info@kavovaryvakcii.sk`.
3. Kontrola: poslať e-mail z inej schránky na info@ (musí doraziť) a odpovedať z info@ do Gmailu → v Gmaile „Zobraziť originál“ → SPF a DKIM = PASS.

## Hotovo, keď

- [ ] existuje verejný repozitár `kavovaryvakcii/kavovary-web-uat`
- [ ] secret `UAT_DEPLOY_TOKEN` je v `kavovary-web`
- [ ] DNS záznam `uat` je pridaný
- [ ] https://uat.kavovaryvakcii.sk zobrazuje zástupnú stránku cez HTTPS
- [ ] info@kavovaryvakcii.sk prijíma aj odosiela poštu
