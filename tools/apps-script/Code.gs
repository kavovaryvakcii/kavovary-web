// Google Apps Script pre kavovaryvakcii.sk – zbiera prechody do obchodov a dáva súhrn pre web.
// Návod na nastavenie: docs/GOOGLE-TABULKA.md. Ukladá sa len produkt, čas a stránka –
// žiadna IP adresa, cookies ani iné údaje o návštevníkovi.

var SHEETS = {
  clicks: { name: 'Prechody', header: ['Čas', 'ID produktu', 'Obchod', 'Produkt', 'Cena €', 'Zľava %', 'Stránka'] },
  sales: { name: 'Predaje', header: ['Dátum', 'ID produktu (sub-ID)', 'Obchod', 'Suma €', 'Provízia €', 'Poznámka'] },
};
var STATS_DAYS = 30;

/** Spustí sa ručne (aj po každej novej verzii): hárky s hlavičkami, prehľad a hodinový spúšťač. */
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

  updateOverview();

  // Prehľad sa obnovuje sám každú hodinu (starý spúšťač sa najprv zmaže, aby sa nezdvojil).
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'updateOverview') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('updateOverview').timeBased().everyHours(1).create();
}

/** Menu v tabuľke: Štatistika → Obnoviť prehľad. */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Štatistika').addItem('Obnoviť prehľad', 'updateOverview').addToUi();
}

/** Prepočíta hárok „Prehľad“ (hodnoty, nie vzorce – funguje v každom jazyku tabuľky). */
function updateOverview() {
  var ss = SpreadsheetApp.getActive();
  var tz = Session.getScriptTimeZone();
  var now = new Date();
  var values = function (name, cols) {
    var sh = ss.getSheetByName(name);
    return sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, cols).getValues() : [];
  };
  var o = overview(values(SHEETS.clicks.name, 7), values(SHEETS.sales.name, 6), now, STATS_DAYS, function (d) {
    return Utilities.formatDate(d, tz, 'yyyy-MM-dd');
  });
  var p = ss.getSheetByName('Prehľad') || ss.insertSheet('Prehľad', 0);
  p.clear();
  p.getRange(1, 1).setValue('Aktualizované: ' + Utilities.formatDate(now, tz, 'dd.MM.yyyy HH:mm') + ' (obnovuje sa každú hodinu, ručne: menu Štatistika → Obnoviť prehľad)');
  var block = function (col, title, header, rows, empty) {
    p.getRange(3, col).setValue(title).setFontWeight('bold');
    var data = [header].concat(rows.length ? rows : [[empty].concat(header.slice(1).map(function () { return ''; }))]);
    p.getRange(4, col, data.length, header.length).setValues(data);
    p.getRange(4, col, 1, header.length).setFontWeight('bold');
  };
  block(1, 'Prechody za ' + STATS_DAYS + ' dní podľa obchodu', ['Obchod', 'Prechody', 'Priemerná cena €'], o.byShop, 'zatiaľ žiadne');
  block(5, 'Prechody po dňoch', ['Deň', 'Prechody'], o.byDay, 'zatiaľ žiadne');
  block(8, 'Najžiadanejšie produkty za ' + STATS_DAYS + ' dní', ['Produkt', 'Obchod', 'Prechody', 'Cena €', 'Zľava %'], o.top, 'zatiaľ žiadne');
  block(14, 'Predaje podľa obchodu (z Dognetu)', ['Obchod', 'Predaje', 'Suma €', 'Provízia €'], o.sales, 'zatiaľ žiadne');
  p.autoResizeColumns(1, 17);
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
