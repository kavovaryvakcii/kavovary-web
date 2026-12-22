// Google Apps Script pre kavovaryvakcii.sk – zbiera prechody do obchodov a dáva súhrn pre web.
// Návod na nastavenie: docs/GOOGLE-TABULKA.md. Ukladá sa len produkt, čas a stránka –
// žiadna IP adresa, cookies ani iné údaje o návštevníkovi.

var SHEETS = {
  clicks: { name: 'Prechody', header: ['Čas', 'ID produktu', 'Obchod', 'Produkt', 'Cena €', 'Zľava %', 'Stránka'] },
  sales: { name: 'Predaje', header: ['Dátum', 'ID produktu (sub-ID)', 'Obchod', 'Suma €', 'Provízia €', 'Poznámka'] },
};
var STATS_DAYS = 30;

/** Spustí sa raz ručne: vytvorí hárky s hlavičkami a hárok „Prehľad“ so vzorcami. */
function setup() {
  var ss = SpreadsheetApp.getActive();
  Object.keys(SHEETS).forEach(function (k) {
    var s = SHEETS[k];
    var sh = ss.getSheetByName(s.name) || ss.insertSheet(s.name);
    sh.getRange(1, 1, 1, s.header.length).setValues([s.header]).setFontWeight('bold');
    sh.setFrozenRows(1);
  });
  ss.getSheetByName('Prechody').getRange('A:A').setNumberFormat('dd.MM.yyyy HH:mm');
  ss.getSheetByName('Predaje').getRange('A:A').setNumberFormat('dd.MM.yyyy');

  var p = ss.getSheetByName('Prehľad') || ss.insertSheet('Prehľad', 0);
  p.clear();
  var since = '"&TEXT(TODAY()-30,"yyyy-mm-dd")&"';
  p.getRange('A1').setValue('Prechody do obchodov za 30 dní podľa obchodu').setFontWeight('bold');
  p.getRange('A2').setFormula(
    '=IFERROR(QUERY(Prechody!A:G,"select C, count(B), avg(E) where A >= date \'' + since + '\' group by C order by count(B) desc label C \'Obchod\', count(B) \'Prechody\', avg(E) \'Priemerná cena €\'",1),"zatiaľ žiadne prechody")',
  );
  p.getRange('E1').setValue('Prechody po dňoch').setFontWeight('bold');
  p.getRange('E2').setFormula(
    '=IFERROR(QUERY(Prechody!A:G,"select toDate(A), count(B) where A is not null group by toDate(A) order by toDate(A) desc label toDate(A) \'Deň\', count(B) \'Prechody\'",1),"zatiaľ žiadne prechody")',
  );
  p.getRange('H1').setValue('Najžiadanejšie produkty za 30 dní').setFontWeight('bold');
  p.getRange('H2').setFormula(
    '=IFERROR(QUERY(Prechody!A:G,"select D, C, count(B), avg(E), avg(F) where A >= date \'' + since + '\' group by D, C order by count(B) desc limit 100 label D \'Produkt\', C \'Obchod\', count(B) \'Prechody\', avg(E) \'Cena €\', avg(F) \'Zľava %\'",1),"zatiaľ žiadne prechody")',
  );
  p.getRange('N1').setValue('Predaje podľa obchodu (z Dognetu)').setFontWeight('bold');
  p.getRange('N2').setFormula(
    '=IFERROR(QUERY(Predaje!A:F,"select C, count(A), sum(D), sum(E) where A is not null group by C order by count(A) desc label C \'Obchod\', count(A) \'Predaje\', sum(D) \'Suma €\', sum(E) \'Provízia €\'",1),"zatiaľ žiadne predaje")',
  );
  // Vzorce sa zapisujú v anglickej syntaxi (čiarky) – Tabuľky ich zobrazia podľa jazyka účtu.
  p.setFrozenRows(1);
}

/** Web posiela prechody sem (navigator.sendBeacon, text/plain s JSON). */
function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var row = clickRow(data, new Date());
    if (row) SpreadsheetApp.getActive().getSheetByName(SHEETS.clicks.name).appendRow(row);
  } catch (err) {
    // neplatná správa – ignoruje sa
  }
  return ContentService.createTextOutput('ok');
}

/** ?action=stats – súhrn pre build webu (počty za 30 dní podľa ID produktu). Bez parametra – kontrola, že skript beží. */
function doGet(e) {
  if (!e || !e.parameter || e.parameter.action !== 'stats') {
    return ContentService.createTextOutput('Skript beží. Štatistika: pridajte ?action=stats');
  }
  var ss = SpreadsheetApp.getActive();
  var now = new Date();
  var out = { generatedAt: now.toISOString(), days: STATS_DAYS, clicks: {}, sales: {} };
  var c = ss.getSheetByName(SHEETS.clicks.name);
  if (c && c.getLastRow() > 1) out.clicks = countById(c.getRange(2, 1, c.getLastRow() - 1, 2).getValues(), 0, 1, now, STATS_DAYS);
  var s = ss.getSheetByName(SHEETS.sales.name);
  if (s && s.getLastRow() > 1) out.sales = countById(s.getRange(2, 1, s.getLastRow() - 1, 2).getValues(), 0, 1, now, STATS_DAYS);
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
