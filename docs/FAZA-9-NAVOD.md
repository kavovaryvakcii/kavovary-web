# Návod k fáze 9: údaje prevádzkovateľa, návštevnosť, kontrola cookies

Všetko je zadarmo. Na UAT nemusí byť hotové nič z tohto. Časť 1 treba urobiť pred spustením ostrého webu.

## 1. Údaje prevádzkovateľa (povinné pred spustením)

Zákon č. 22/2004 Z. z. o elektronickom obchode (§ 4) vyžaduje, aby web uvádzal, kto ho prevádzkuje. Kým údaje chýbajú, na UAT sú na stránkach **Kontakt** a **Ochrana osobných údajov** žlto označené miesta a ostrý web sa nedá nasadiť.

Pošlite mi do chatu:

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

Obrázky produktov idú zo serverov obchodov. Treba overiť, či pri tom nenastavujú cookies.

1. V Chrome na počítači stlačte **Ctrl + Shift + N** (anonymné okno).
2. Otvorte **https://uat.kavovaryvakcii.sk** a posuňte stránku až dole, aby sa načítali všetky obrázky. Na nič neklikajte.
3. Stlačte **F12**. Otvorí sa panel pre vývojárov.
4. Hore v paneli kliknite na **Application** (ak ho nevidíte, kliknite na **»**).
5. Vľavo rozbaľte **Cookies**.
6. Pošlite mi snímku panela. Ak je pod **Cookies** pri každej adrese prázdna tabuľka, je to v poriadku.

Anonymné okno Chromu môže cookies iných webov blokovať. Ak je v riadku s adresou ikona oka, kliknite na ňu, cookies pre túto stránku povoľte a zopakujte bod 2.
