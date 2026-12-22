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

Odporúčané (ochrana pred zneužitím subdomén): GitHub → profil → **Settings** → **Pages** → **Add a domain** → `kavovaryvakcii.sk` → GitHub ukáže TXT záznam → pridať ho vo Websupporte → **Verify**.

## 5. Prvé nasadenie a GitHub Pages pre UAT

1. Prvé nasadenie prebehne po zlúčení zmien do vetvy `uat` (pull request). Beh je vidieť v `kavovary-web` → **Actions** → „UAT – build a nasadenie“.
2. Po úspešnom behu: repozitár `kavovary-web-uat` → **Settings** → **Pages**:
   - Source: **Deploy from a branch**, Branch: `gh-pages`, priečinok `/ (root)` → Save.
   - Custom domain: `uat.kavovaryvakcii.sk` (vyplní sa samo zo súboru CNAME) → po vydaní certifikátu zaškrtnúť **Enforce HTTPS** (môže trvať do 24 h).
3. Kontrola: https://uat.kavovaryvakcii.sk ukáže zástupnú stránku s červeným pruhom „UAT – testovacia verzia“ a časom nasadenia.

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
