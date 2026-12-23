// Úvodné texty kategórií (SEO aj návštevníci). Zobrazia sa pod nadpisom výpisu:
// prvé 2 riadky a odkaz „Viac“, celý text je v HTML pre vyhľadávače.
// Kľúč = kľúč záložky (TABS) alebo podkategórie (SUBCATEGORIES) z config/taxonomy.ts.
// Texty môže majiteľ upravovať priamo tu; odseky oddeľte prázdnym riadkom.

export const CATEGORY_TEXTS: Record<string, string> = {
  // ---- Záložky ----
  kavovary: `Prehľad aktuálnych akcií na kávovary zo slovenských e-shopov na jednom mieste. Nájdete tu automatické kávovary, ktoré zvládnu espresso aj cappuccino stlačením tlačidla, pákové kávovary pre tých, ktorí si kávu radi pripravujú sami, kapsulové kávovary pre rýchlu a čistú prípravu aj prekvapkávacie kávovary na väčšie množstvo filtrovanej kávy.

Ponuky sa aktualizujú niekoľkokrát denne priamo z feedov obchodov a sú zoradené podľa výšky zľavy. Pri každom kávovare vidíte akciovú aj pôvodnú cenu a obchod, ktorý ho predáva. Ak ten istý model ponúka viac obchodov, na stránke produktu ich nájdete zoradené od najlacnejšieho. Pred kúpou si porovnajte najmä typ prípravy, objem nádržky na vodu, možnosti napeňovania mlieka a náročnosť údržby.`,

  kava: `Akciové ponuky kávy zo slovenských e-shopov: zrnková a mletá káva, kapsuly, instantná káva aj degustačné sady na vyskúšanie viacerých druhov. Ponuky sú zoradené podľa výšky zľavy a aktualizujú sa niekoľkokrát denne.

Pri výbere sa oplatí pozrieť na pôvod a spôsob praženia, pomer arabiky a robusty a na to, pre aký spôsob prípravy je káva určená. Na espresso sa zvyčajne hodí tmavšie praženie, na prekvapkávanie a ručnú prípravu skôr svetlejšie. Pri kapsulách skontrolujte, či sú kompatibilné s vaším kávovarom. Pri zľavnenej káve sledujte aj hmotnosť balenia – výhodnosť ponuky najlepšie porovnáte podľa ceny za kilogram.`,

  rucna: `Pomôcky na ručnú prípravu kávy v akcii: French press, moka kanvičky, drippery a filtre, pomôcky na cold brew a ďalšie. Ručná príprava je obľúbená pre jednoduchosť, nízku cenu vybavenia a možnosť vyladiť chuť kávy podľa seba.

Pri každom spôsobe prípravy hrá dôležitú úlohu hrúbka mletia, teplota vody a čas lúhovania. French press potrebuje hrubšie mletú kávu, dripper strednú a moka kanvička jemnejšiu. Ponuky sú zoradené podľa zľavy a aktualizujú sa niekoľkokrát denne z feedov slovenských obchodov. Pri každej ponuke vidíte akciovú aj pôvodnú cenu a odkaz priamo do obchodu.`,

  prislusenstvo: `Príslušenstvo ku kávovarom a ku káve v akcii: mlynčeky, napeňovače a kanvičky na mlieko, baristické pomôcky, prostriedky na čistenie a odvápnenie, dózy na skladovanie kávy aj šálky a hrnčeky.

Správne príslušenstvo vie výrazne zlepšiť výsledok aj s bežným kávovarom. Čerstvo pomletá káva má výraznejšiu arómu, pravidelné odvápnenie predlžuje životnosť kávovaru a vzduchotesná dóza pomáha udržať kávu dlhšie čerstvú. Ponuky sú zoradené podľa výšky zľavy a aktualizujú sa niekoľkokrát denne. Pri čistiacich prostriedkoch a náhradných dieloch si pred kúpou overte, či sú určené pre váš model kávovaru.`,

  // ---- Kávovary ----
  automaticky: `Automatické kávovary v akcii zo slovenských e-shopov. Automatický kávovar sám pomelie zrnká, natlačí a uvarí kávu a mnohé modely pripravia aj nápoje s mliekom. Hodí sa pre domácnosti a kancelárie, kde chcete dobrú kávu bez zručnosti baristu.

Pri výbere porovnajte typ mlynčeka (keramický alebo oceľový), možnosti nastavenia hrúbky mletia a množstva kávy, spôsob napeňovania mlieka (manuálna tryska alebo automatický systém), objem nádržky na vodu a zásobníka na zrná a náročnosť čistenia. Vyššia cena často znamená viac nápojov na jedno stlačenie a pohodlnejšiu údržbu. Ponuky sú zoradené podľa zľavy a pri každom modeli vidíte, v ktorom obchode je práve najlacnejší.`,

  kapsulovy: `Kapsulové kávovary v akcii. Kapsulový kávovar je najjednoduchší spôsob, ako si pripraviť espresso alebo lungo: vložíte kapsulu, stlačíte tlačidlo a za chvíľu máte kávu. Príprava je čistá, rýchla a chuť je zakaždým rovnaká.

Pred kúpou si overte, aký systém kapsúl kávovar používa, lebo kapsuly rôznych systémov nie sú navzájom zameniteľné. Od toho závisí výber druhov kávy aj cena jednej šálky. Porovnajte aj objem nádržky na vodu, veľkosť zásobníka na použité kapsuly a možnosť prípravy nápojov s mliekom. Kapsuly v akcii nájdete v kategórii Káva.`,

  pakovy: `Pákové kávovary v akcii zo slovenských e-shopov. Pákový kávovar (espresso s portafiltrom) dáva najväčšiu kontrolu nad prípravou: sami si zvolíte kávu, hrúbku mletia, množstvo aj natlačenie. Výsledkom môže byť espresso kaviarenskej kvality, vyžaduje však trochu cviku.

Pri výbere sledujte spôsob ohrevu (termoblok alebo bojler), výkon parnej trysky na napeňovanie mlieka, priemer a materiál portafiltra a dostupnosť sít pre jednu a dve šálky. K pákovému kávovaru sa oplatí mať aj kvalitný mlynček, pretože čerstvo a správne pomletá káva má na výsledok veľký vplyv. Ponuky sú zoradené podľa zľavy.`,

  prekvapkavany: `Prekvapkávacie kávovary v akcii. Prekvapkávací (filtrový) kávovar pripraví naraz väčšie množstvo jemnejšej filtrovanej kávy, preto je obľúbený v rodinách a kanceláriách. Obsluha je jednoduchá: voda, filter, mletá káva a tlačidlo.

Pri výbere porovnajte objem kanvice, materiál (sklenená kanvica s ohrevnou platňou alebo termokanvica, ktorá kávu udrží teplú bez prepálenia), možnosť časovača, permanentný filter namiesto papierových a funkciu proti odkvapkávaniu pri vybratí kanvice. Na prekvapkávanie sa hodí stredne mletá káva so svetlejším alebo stredným pražením. Ponuky sú zoradené podľa výšky zľavy.`,

  ine: `Ostatné kávovary v akcii, ktoré nepatria do hlavných skupín: napríklad kombinované a špeciálne kávovary či iné zariadenia na prípravu kávy. Ponuky pochádzajú z feedov slovenských e-shopov a aktualizujú sa niekoľkokrát denne.

Pri každom produkte si pozrite popis a parametre na stránke obchodu, aby ste mali istotu, že zodpovedá vašim predstavám o spôsobe prípravy, objeme a údržbe. Ponuky sú zoradené podľa zľavy; pri každej vidíte akciovú aj pôvodnú cenu a obchod, ktorý produkt predáva.`,

  // ---- Káva ----
  'degustacne-sady': `Degustačné sady kávy v akcii. Sada niekoľkých menších balení je ideálna, ak chcete vyskúšať kávy z rôznych krajín, s rôznym spôsobom spracovania alebo stupňom praženia skôr, než si kúpite väčšie balenie. Hodí sa aj ako darček pre milovníka kávy.

Pri výbere sa pozrite, či sada obsahuje zrnkovú alebo mletú kávu a pre aký spôsob prípravy je určená. Porovnajte aj celkovú hmotnosť sady, aby ste vedeli posúdiť cenu za kilogram. Ponuky sú zoradené podľa zľavy a aktualizujú sa niekoľkokrát denne.`,

  instantna: `Instantná káva v akcii zo slovenských e-shopov. Instantná káva sa pripraví za pár sekúnd len zaliatím horúcou vodou, netreba kávovar ani filter. Hodí sa do práce, na cesty aj na rýchlu prípravu ľadovej kávy.

Na trhu je sušená mrazom (freeze-dried), ktorá si zvyčajne zachová viac arómy, aj sušená rozprašovaním. Existujú aj instantné zmesi s mliekom a cukrom alebo ochutené varianty. Pri porovnávaní ponúk sledujte hmotnosť balenia a cenu za porciu. Ponuky sú zoradené podľa výšky zľavy.`,

  kapsuly: `Kávové kapsuly v akcii. Kapsuly sú pohodlný spôsob, ako mať doma rôzne druhy kávy – od jemného lungo po intenzívne espresso, často aj s príchuťami alebo na prípravu nápojov s mliekom.

Najdôležitejšia je kompatibilita: kapsuly jednotlivých systémov nie sú navzájom zameniteľné, preto si pri každej ponuke overte, pre ktorý kávovar sú určené. Porovnávajte cenu za jednu kapsulu, nie len za balenie, a pri veľkých zľavách aj dátum minimálnej trvanlivosti. Ponuky sú zoradené podľa zľavy a aktualizujú sa niekoľkokrát denne.`,

  'zrnkova-a-mleta': `Zrnková a mletá káva v akcii zo slovenských e-shopov a pražiarní. Zrnková káva si dlhšie zachová arómu a umožní vám pomlieť ju presne pre váš spôsob prípravy, mletá káva je pohodlnejšia, ak doma nemáte mlynček.

Pri výbere sledujte pôvod kávy, pomer arabiky a robusty, stupeň praženia a odporúčaný spôsob prípravy. Na espresso a automatické kávovary sa zvyčajne hodí stredné až tmavé praženie, na filter a ručnú prípravu svetlejšie. Výhodnosť ponuky najlepšie posúdite podľa ceny za kilogram. Ponuky sú zoradené podľa výšky zľavy.`,

  'kava-ostatne': `Ostatná káva v akcii, ktorá nepatrí do hlavných skupín – napríklad kávové špeciality, kávy s príchuťou, kávové nápoje alebo balenia, ktoré obchod presnejšie nezaradil. Ponuky pochádzajú z feedov slovenských e-shopov a aktualizujú sa niekoľkokrát denne.

Pri každej ponuke si pozrite popis v obchode, aby ste vedeli, o aký druh kávy ide a pre aký spôsob prípravy je určená. Ponuky sú zoradené podľa zľavy a pri každej vidíte akciovú aj pôvodnú cenu.`,

  // ---- Ručná príprava ----
  'cold-brew': `Pomôcky na cold brew v akcii. Cold brew je káva lúhovaná v studenej vode niekoľko hodín. Výsledkom je jemná, menej kyslá káva, ktorá sa výborne hodí na leto, s mliekom aj s ľadom.

Na prípravu stačí nádoba s jemným filtrom; kávu zvyčajne pomeliete nahrubo a necháte lúhovať v chladničke. Pri výbere porovnajte objem nádoby, typ filtra (kovový, látkový alebo papierový) a jednoduchosť čistenia. Ponuky sú zoradené podľa výšky zľavy a aktualizujú sa niekoľkokrát denne.`,

  drippery: `Drippery a ručné filtre v akcii. Prekvapkávanie cez dripper (pour-over) je jednoduchý spôsob, ako si pripraviť čistú a aromatickú filtrovanú kávu a vychutnať rozdiely medzi jednotlivými druhmi.

Drippery sa líšia tvarom (kužeľ alebo plochý spodok), materiálom (keramika, sklo, plast, kov) a typom filtrov, ktoré používajú. Pri výbere si overte, aké papierové filtre k dripperu potrebujete a či sú ľahko dostupné. Na prípravu sa hodí stredne jemne mletá káva a kanvica s tenkým hrdlom na presné nalievanie. Ponuky sú zoradené podľa zľavy.`,

  'french-press': `French press v akcii zo slovenských e-shopov. French press (piestová kanvička) je jeden z najjednoduchších spôsobov prípravy kávy: hrubo mletú kávu zalejete horúcou vodou, necháte niekoľko minút lúhovať a piestom so sitkom oddelíte usadeninu. Káva má plné telo a výraznú chuť.

Pri výbere porovnajte objem, materiál nádoby (sklo, nerez, dvojité steny na udržanie teploty) a kvalitu sitka. French press sa dá použiť aj na prípravu čaju alebo na jednoduché napenenie mlieka. Ponuky sú zoradené podľa výšky zľavy.`,

  moka: `Moka kanvičky v akcii. Moka kanvička pripravuje silnú kávu tlakom pary priamo na sporáku. Je cenovo dostupná, nepotrebuje elektrinu a vydrží roky.

Pri výbere sledujte počet šálok (veľkosť kanvičky), materiál a vhodnosť pre váš typ sporáka – klasické hliníkové kanvičky nie sú vhodné na indukciu, na tú potrebujete nerezový model alebo model s indukčným dnom. Do moka kanvičky patrí jemnejšie mletá káva, nie však taká jemná ako na espresso. Ponuky sú zoradené podľa zľavy a aktualizujú sa niekoľkokrát denne.`,

  'rucna-ostatne': `Ostatné pomôcky na ručnú prípravu kávy v akcii, ktoré nepatria do hlavných skupín – napríklad AeroPress, vákuové kávovary, džezvy, sady na prípravu či ďalšie doplnky. Ponuky pochádzajú z feedov slovenských e-shopov.

Pri každom produkte si pozrite popis a parametre v obchode, aby ste vedeli, aký spôsob prípravy a aké množstvo kávy umožňuje. Ponuky sú zoradené podľa zľavy a pri každej vidíte akciovú aj pôvodnú cenu.`,

  // ---- Príslušenstvo ----
  'baristicke-pomocky': `Baristické pomôcky v akcii: tampery, podložky, odklepávače, váhy, kanvičky a ďalšie doplnky pre domácich baristov. Správne pomôcky uľahčujú prácu s pákovým kávovarom a pomáhajú pripraviť kávu stále rovnakej kvality.

Pri tamperi skontrolujte, či jeho priemer zodpovedá priemeru sitka vo vašom portafiltri. Digitálna váha s časovačom pomáha presne dávkovať kávu a sledovať čas extrakcie. Ponuky sú zoradené podľa výšky zľavy a aktualizujú sa niekoľkokrát denne z feedov slovenských obchodov.`,

  cistenie: `Prostriedky na čistenie a odvápnenie kávovarov v akcii. Pravidelné odvápnenie a čistenie predlžuje životnosť kávovaru, udržuje správnu teplotu a tlak a zabraňuje tomu, aby usadeniny ovplyvňovali chuť kávy.

V ponuke sú odvápňovače, čistiace tablety pre automatické kávovary, prostriedky na čistenie mliečneho systému a vodné filtre. Pred kúpou si v návode ku kávovaru overte, aký typ prostriedku výrobca odporúča – nevhodný prípravok môže poškodiť tesnenia. Ponuky sú zoradené podľa zľavy.`,

  mlynceky: `Mlynčeky na kávu v akcii. Čerstvo pomletá káva má výrazne viac arómy ako káva mletá vopred, preto je mlynček jedným z najdôležitejších doplnkov pre každého, kto si kávu pripravuje doma.

Najväčší rozdiel je medzi nožovými mlynčekmi, ktoré kávu sekajú nerovnomerne, a mlynčekmi s kameňmi (kužeľovými alebo plochými), ktoré melú rovnomerne a umožňujú nastaviť hrúbku mletia. Ručné mlynčeky sú tiché a vhodné na cesty, elektrické pohodlnejšie. Pri výbere sledujte rozsah nastavenia hrúbky – na espresso potrebujete jemné mletie, na French press hrubé. Ponuky sú zoradené podľa zľavy.`,

  napenovace: `Napeňovače a kanvičky na mlieko v akcii. S dobre napeneným mliekom si doma pripravíte cappuccino, latte alebo flat white aj bez drahého kávovaru.

Elektrické napeňovače mlieko zároveň ohrejú a niektoré pripravia aj studenú penu. Ručné napeňovače sú lacnejšie a nenáročné na údržbu. Nerezové kanvičky s výlevkou sú určené na napeňovanie parnou tryskou pákového kávovaru a na latte art. Pri výbere porovnajte objem, možnosť prípravy studenej peny a jednoduchosť čistenia. Ponuky sú zoradené podľa výšky zľavy.`,

  skladovanie: `Dózy a pomôcky na skladovanie kávy v akcii. Káva po otvorení balenia rýchlo stráca arómu – škodí jej vzduch, svetlo, vlhkosť aj teplo. Vhodná dóza pomáha udržať kávu dlhšie čerstvú.

Najlepšie sú nepriehľadné vzduchotesné nádoby, ideálne s jednocestným ventilom alebo mechanizmom na vytlačenie vzduchu. Pri výbere porovnajte objem (koľko kávy zvyčajne spotrebujete za dva až tri týždne), materiál a tesnenie veka. Ponuky sú zoradené podľa zľavy a aktualizujú sa niekoľkokrát denne.`,

  salky: `Šálky a hrnčeky na kávu v akcii: espresso šálky, šálky na cappuccino, poháre na latte, termohrnčeky na cesty aj dvojstenné poháre, ktoré dlhšie držia teplotu.

Veľkosť šálky ovplyvňuje, ako káva chutí a vyzerá – espresso sa podáva v malej predhriatej šálke s hrubšími stenami, cappuccino v šálke s objemom približne 150 až 200 ml a latte vo vyššom pohári. Pri termohrnčekoch sledujte, či sú tesné a vhodné do umývačky. Ponuky sú zoradené podľa výšky zľavy.`,

  'prislusenstvo-ostatne': `Ostatné príslušenstvo ku kávovarom a ku káve v akcii, ktoré nepatrí do hlavných skupín – napríklad náhradné diely, filtre, doplnky ku kávovarom či darčekové sady. Ponuky pochádzajú z feedov slovenských e-shopov a aktualizujú sa niekoľkokrát denne.

Pri náhradných dieloch a doplnkoch si vždy overte, či sú určené pre váš model kávovaru. Ponuky sú zoradené podľa zľavy a pri každej vidíte akciovú aj pôvodnú cenu a obchod.`,
};

export function categoryText(key: string): string | undefined {
  return CATEGORY_TEXTS[key];
}
