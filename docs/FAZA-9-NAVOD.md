# Návod k fáze 9: údaje prevádzkovateľa, návštevnosť, kontrola cookies

Všetko je zadarmo. Na UAT nemusí byť hotové nič z tohto. Časť 1 treba urobiť pred spustením ostrého webu.

## 1. Údaje prevádzkovateľa (povinné pred spustením)

Podnikateľ musí podľa zákona č. 22/2004 Z. z. o elektronickom obchode (§ 4) uviesť, kto web prevádzkuje. Spracovanie osobných údajov vyžaduje meno a kontakt aj pri súkromnej osobe. Kým údaje chýbajú, na UAT sú na stránkach **Kontakt** a **Ochrana osobných údajov** žlto označené miesta a ostrý web sa nedá nasadiť.

Web má dva typy prevádzkovateľa (`OPERATOR` v `config/site.ts`):

- **`osoba`** (nastavené teraz): súkromná osoba a web bez provízií a reklamy. Povinné je **meno a priezvisko**, e-mail je na stránke vždy. Adresa, telefón a orgán dozoru sa ukážu, len keď ich vyplníme.
- **`podnikatel`**: živnostník alebo firma, povinné je všetko z tabuľky nižšie. So zapnutými províziami musí byť nastavený tento typ.

Pred spustením si s odborníkom overte, ktoré údaje musí uvádzať nezárobkový web súkromnej osoby.

Podnikateľ mi pošle do chatu:

| Údaj | Živnostník | Firma |
|---|---|---|
| Prevádzkovateľ | meno a priezvisko alebo obchodné meno zo živnostenského registra | obchodné meno, napr. „ABC s. r. o.“ |
| Adresa | miesto podnikania | sídlo |
| IČO | 8 číslic | 8 číslic |
| Zápis v registri | okresný úrad a číslo živnostenského registra | obchodný register, súd, oddiel a vložka |
| Telefón | číslo, na ktorom vás zastihnú | rovnako |
| IČ DPH | len ak ste platiteľ DPH | rovnako |

- Údaje budú **verejné** na webe aj v repozitári na GitHube. Zvážte preto samostatné telefónne číslo.
- **Orgán dozoru** je inšpektorát Slovenskej obchodnej inšpekcie pre váš kraj. Stačí mi adresa prevádzkovateľa, inšpektorát podľa nej dohľadám a pošlem vám ho na potvrdenie.
- Kde údaje nájdete: živnostník na **https://www.zrsr.sk**, firma na **https://www.orsr.sk**.
- Právne texty nie sú právnym poradenstvom. Pred spustením ich odporúčam dať skontrolovať právnikovi.

## 2. Návštevnosť: Cloudflare Web Analytics

Meranie je bez cookies, preto netreba lištu so súhlasom. Meria sa len ostrý web, nie UAT.

1. Otvorte **https://dash.cloudflare.com/sign-up**.
2. Zadajte e-mail (napr. info@kavovaryvakcii.sk) a heslo a účet vytvorte. Otvorte potvrdzovací e-mail a kliknite na odkaz v ňom.
3. Ak vás Cloudflare vyzve pridať doménu alebo zmeniť menné servery (nameservers), **nepokračujte v tom**. DNS ostáva vo Websupporte.
4. V ľavom menu nájdite **Web Analytics** (môže byť v časti **Analytics & Logs**) a kliknite na **Add a site**.
5. Do poľa **Hostname** napíšte `kavovaryvakcii.sk` a kliknite na **Done**.
6. Zobrazí sa kúsok kódu. Je v ňom `"token": "…"` s 32 znakmi. Skopírujte celý kód a pošlite mi ho do chatu. Nie je tajný, bude viditeľný v kóde webu.
7. Ak sa pýta na kartu alebo platený plán, zastavte sa a pošlite mi snímku. Táto služba je zadarmo.

Ponuka v Cloudflare sa môže zmeniť. Ak niečo nesedí s návodom, pošlite mi snímku.

## 3. Kontrola cookies pri obrázkoch

Obrázky produktov idú zo serverov obchodov. Treba overiť, či pri tom nenastavujú cookies. Karta **Application** ukazuje len cookies nášho webu, preto treba kartu **Network**.

1. V Chrome na počítači stlačte **Ctrl + Shift + N** (anonymné okno).
2. Stlačte **F12**. Otvorí sa panel pre vývojárov.
3. Hore v paneli kliknite na **Network**.
4. Zaškrtnite **Disable cache**.
5. Otvorte **https://uat.kavovaryvakcii.sk** a pomaly posuňte stránku až dole, aby sa načítali všetky obrázky. Na nič neklikajte.
6. Do poľa **Filter** v paneli napíšte presne: `has-response-header:set-cookie`
7. Pošlite mi snímku panela aj so spodným riadkom, kde je počet požiadaviek (napr. „0 / 620 requests“). **Prázdny zoznam = žiadny server cookies nenastavuje.**
