// Google Apps Script pre kavovaryvakcii.sk – zbiera prechody do obchodov a dáva súhrn pre web.
// Prijíma aj hodnotenia produktov a spätnú väzbu k webu (tá posiela e-mail majiteľovi).
// Návod na nastavenie: docs/GOOGLE-TABULKA.md. IP adresa ani cookies sa neukladajú;
// e-mail návštevníka len vtedy, keď ho sám napíše do spätnej väzby.

var SHEETS = {
  clicks: { name: 'Prechody', header: ['Čas', 'ID produktu', 'Obchod', 'Produkt', 'Cena €', 'Zľava %', 'Stránka', 'Kategória'] },
  sales: { name: 'Predaje', header: ['Dátum', 'ID produktu (sub-ID)', 'Obchod', 'Suma €', 'Provízia €', 'Poznámka'] },
  ratings: { name: 'Hodnotenia', header: ['Čas', 'ID produktu', 'Kľúč produktu', 'Hviezdičky', 'Text', 'Schválené', 'Produkt', 'Stránka'] },
  feedback: { name: 'Spätná väzba', header: ['Čas', 'Prostredie', 'Hviezdičky', 'Text', 'E-mail', 'Stránka', 'Zariadenie'] },
};
/**
 * Sadzby na odhad provízie (hárok Prehľad, mesačný súhrn). Vypĺňa ich len majiteľ: skript hárok iba založí
 * s názvami obchodov a potom ho už len číta.
 */
var RATES = {
  name: 'Sadzby',
  header: ['Obchod', 'Kategória (prázdne = všetky)', 'Provízia', 'Podiel nákupov', 'Poznámka'],
  shops: ['Coffeein.sk', 'MilenialCafe.sk', 'Klarstein.sk', '4Home.sk', 'Tchibo.sk'],
};
/** Koľko mesiacov ukáže mesačný súhrn. */
var MONTHS_SHOWN = 12;
/** true = aj hviezdičky sa započítajú až po zaškrtnutí „Schválené“ (pri spame). Text sa vždy zobrazí až po schválení. */
var STARS_NEED_APPROVAL = false;
var STATS_DAYS = 30;
/**
 * Kam chodia upozornenia na spätnú väzbu a týždenný súhrn. Prázdne = priamo majiteľovi tabuľky.
 * Nedávať sem adresu presmerovanú na ten istý Gmail (info@): Gmail správu, ktorú si účet cez presmerovanie
 * poslal sám sebe, v doručenej pošte nezobrazí – ostane len v odoslaných.
 */
var NOTIFY_EMAIL = '';
/** Najviac správ spätnej väzby za hodinu (ochrana pred robotmi); ďalšie sa zahodia. */
var FEEDBACK_PER_HOUR = 30;
/** Spätná väzba staršia ako toľko mesiacov sa sama zmaže (sľubuje to stránka Ochrana osobných údajov). */
var FEEDBACK_MONTHS = 24;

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
  var h = ss.getSheetByName('Hodnotenia');
  h.getRange('A:A').setNumberFormat('dd.MM.yyyy HH:mm');
  h.getRange('E:E').setWrap(true);
  h.setColumnWidth(5, 400);
  // Stĺpec „Schválené“: zaškrtávacie políčko pri každom existujúcom riadku (nové dostanú políčko pri zápise).
  // Prázdne riadky políčko nedostanú – inak by sa nové hodnotenia zapisovali až za ne.
  if (h.getLastRow() > 1) h.getRange(2, 6, h.getLastRow() - 1, 1).insertCheckboxes();

  var f = ss.getSheetByName('Spätná väzba');
  f.getRange('A:A').setNumberFormat('dd.MM.yyyy HH:mm');
  f.getRange('D:D').setWrap(true);
  f.setColumnWidth(4, 400);

  if (!ss.getSheetByName(RATES.name)) {
    var r = ss.insertSheet(RATES.name);
    r.getRange(1, 1, 1, RATES.header.length).setValues([RATES.header]).setFontWeight('bold');
    r.setFrozenRows(1);
    r.getRange('C:D').setNumberFormat('0.0%');
    r.getRange(2, 1, RATES.shops.length, 1).setValues(RATES.shops.map(function (s) { return [s]; }));
    r.autoResizeColumns(1, RATES.header.length);
  }

  updateOverview();

  // Prehľad sa obnovuje sám každú hodinu (starý spúšťač sa najprv zmaže, aby sa nezdvojil).
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (['updateOverview', 'sendWeeklyFeedback'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('updateOverview').timeBased().everyHours(1).create();
  // Súhrn spätnej väzby: každý pondelok ráno, ak za týždeň niečo prišlo.
  ScriptApp.newTrigger('sendWeeklyFeedback').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(8).create();
}

function feedbackValues() {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.feedback.name);
  return sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, SHEETS.feedback.header.length).getValues() : [];
}

function notifyEmail() {
  if (NOTIFY_EMAIL) return NOTIFY_EMAIL;
  var owner = SpreadsheetApp.getActive().getOwner();
  return owner ? owner.getEmail() : 'info@kavovaryvakcii.sk';
}

/** Menu Štatistika → Poslať skúšobný e-mail. Pri probléme (napr. chýbajúce povolenie) ukáže chybu. */
function sendTestEmail() {
  var to = notifyEmail();
  MailApp.sendEmail(to, 'Skúška upozornení kavovaryvakcii.sk', 'Upozornenia na spätnú väzbu fungujú.');
  SpreadsheetApp.getUi().alert('Skúšobný e-mail odoslaný na ' + to);
}

function sendWeeklyFeedback() {
  var m = weeklyFeedback(feedbackValues(), new Date());
  if (m) MailApp.sendEmail(notifyEmail(), m.subject, m.body);
}

/** Zmaže spätnú väzbu staršiu ako FEEDBACK_MONTHS (volá sa každú hodinu s prehľadom). */
function deleteOldFeedback() {
  var sh = SpreadsheetApp.getActive().getSheetByName(SHEETS.feedback.name);
  expiredRows(feedbackValues(), new Date(), FEEDBACK_MONTHS).forEach(function (n) { sh.deleteRow(n); });
}

/** Uloží spätnú väzbu a pošle upozornenie. Najprv zápis: správa sa nestratí, ani keď e-mail zlyhá. */
function saveFeedback(row) {
  var cache = CacheService.getScriptCache();
  var key = 'feedback-' + Utilities.formatDate(row[0], 'GMT', 'yyyyMMddHH');
  var count = Number(cache.get(key) || 0);
  if (count >= FEEDBACK_PER_HOUR) return;
  cache.put(key, String(count + 1), 3600);
  SpreadsheetApp.getActive().getSheetByName(SHEETS.feedback.name).appendRow(safeRow(row));
  var m = feedbackMail(row);
  MailApp.sendEmail(notifyEmail(), m.subject, m.body, m.replyTo ? { replyTo: m.replyTo } : {});
}

/** Menu v tabuľke: Štatistika → Obnoviť prehľad. */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Štatistika').addItem('Obnoviť prehľad', 'updateOverview').addItem('Poslať skúšobný e-mail', 'sendTestEmail').addToUi();
}

/** Prepočíta hárok „Prehľad“ (hodnoty, nie vzorce – funguje v každom jazyku tabuľky). */
function updateOverview() {
  deleteOldFeedback();
  var ss = SpreadsheetApp.getActive();
  var tz = Session.getScriptTimeZone();
  var now = new Date();
  var values = function (name, cols) {
    var sh = ss.getSheetByName(name);
    return sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, cols).getValues() : [];
  };
  var clicks = values(SHEETS.clicks.name, SHEETS.clicks.header.length);
  var o = overview(clicks, values(SHEETS.sales.name, 6), now, STATS_DAYS, function (d) {
    return Utilities.formatDate(d, tz, 'yyyy-MM-dd');
  });
  var p = ss.getSheetByName('Prehľad') || ss.insertSheet('Prehľad', 0);
  p.clear();
  var ratingRows = values(SHEETS.ratings.name, 6);
  var pending = pendingReviews(ratingRows);
  p.getRange(2, 1).setValue(
    'Hodnotenia: ' + ratingRows.length + ' spolu, ' + pending + ' s textom čaká na schválenie (hárok Hodnotenia, stĺpec Schválené)',
  ).setFontWeight(pending ? 'bold' : 'normal');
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
  var byMonth = monthly(clicks, values(RATES.name, RATES.header.length), function (d) {
    return Utilities.formatDate(d, tz, 'yyyy-MM');
  }, MONTHS_SHOWN);
  // Mesiac ako text – inak by si ho tabuľka zmenila na dátum.
  p.getRange('S:S').setNumberFormat('@');
  block(19, 'Mesačný súhrn – len ostrý web (odhad podľa hárka Sadzby)', ['Mesiac', 'Obchod', 'Kategória', 'Prechody', 'Priemerná cena €', 'Odhad provízie €'], byMonth, 'zatiaľ žiadne');
  p.autoResizeColumns(1, 24);
}

/** Web posiela prechody sem (navigator.sendBeacon, text/plain s JSON). */
function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var now = new Date();
    var row = clickRow(data, now);
    if (row) SpreadsheetApp.getActive().getSheetByName(SHEETS.clicks.name).appendRow(safeRow(row));
    var rating = ratingRow(data, now);
    if (rating) {
      var h = SpreadsheetApp.getActive().getSheetByName(SHEETS.ratings.name);
      h.appendRow(safeRow(rating));
      h.getRange(h.getLastRow(), 6).insertCheckboxes();
    }
    var feedback = feedbackRow(data, now);
    if (feedback) saveFeedback(feedback);
  } catch (err) {
    // Neplatná správa alebo zlyhaný e-mail: web chybu neukáže, je v editore v časti Vykonania.
    console.error(err);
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
  var out = { generatedAt: now.toISOString(), days: STATS_DAYS, clicks: {}, sales: {}, ratings: {} };
  var c = ss.getSheetByName(SHEETS.clicks.name);
  if (c && c.getLastRow() > 1) out.clicks = countById(c.getRange(2, 1, c.getLastRow() - 1, 2).getValues(), 0, 1, now, STATS_DAYS);
  var s = ss.getSheetByName(SHEETS.sales.name);
  if (s && s.getLastRow() > 1) out.sales = countById(s.getRange(2, 1, s.getLastRow() - 1, 2).getValues(), 0, 1, now, STATS_DAYS);
  var r = ss.getSheetByName(SHEETS.ratings.name);
  if (r && r.getLastRow() > 1) out.ratings = ratingsSummary(r.getRange(2, 1, r.getLastRow() - 1, 6).getValues(), STARS_NEED_APPROVAL);
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
