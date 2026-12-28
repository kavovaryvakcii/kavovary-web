// Čistá logika (bez Google služieb) – rovnaký súbor testuje vitest (tests/apps-script.test.ts).
// Do Apps Scriptu sa vkladá ako samostatný súbor „Logic.gs“ vedľa „Code.gs“.

var DAY_MS = 86400000;

/** Overí prechod do obchodu poslaný z webu; vráti riadok do hárka „Prechody“ alebo null. */
function clickRow(data, now) {
  if (!data || data.type !== 'click') return null;
  var id = String(data.id || '');
  if (!/^[0-9a-f]{12}$/.test(id)) return null;
  var price = Number(data.price);
  var discount = Number(data.discount);
  return [
    now,
    id,
    cut(data.shop, 60),
    cut(data.name, 200),
    isFinite(price) && price >= 0 ? price : '',
    isFinite(discount) && discount >= 0 && discount <= 100 ? Math.round(discount) : '',
    cut(data.page, 200),
    cut(data.category, 40),
  ];
}

/** Stránka ostrého webu (nie UAT ani náhľad). */
function isLive(page) {
  return /^(www\.)?kavovaryvakcii\.sk\//.test(String(page || ''));
}

function cut(v, n) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').slice(0, n);
}

/**
 * Súhrn pre web: počet riadkov podľa ID produktu za posledných `days` dní.
 * rows = hodnoty hárka bez hlavičky; dateCol a idCol sú indexy stĺpcov.
 */
function countById(rows, dateCol, idCol, now, days) {
  var limit = now.getTime() - days * DAY_MS;
  var out = {};
  for (var i = 0; i < rows.length; i++) {
    var d = rows[i][dateCol];
    var t = d instanceof Date ? d.getTime() : new Date(d).getTime();
    var id = String(rows[i][idCol] || '').trim().toLowerCase();
    if (!id || !(t >= limit)) continue;
    out[id] = (out[id] || 0) + 1;
  }
  return out;
}

/** Kľúč produktu pre hodnotenia: EAN (rovnaký produkt v rôznych obchodoch) alebo ID ponuky. */
var RATING_KEY = /^(ean:\d{8,14}|[0-9a-f]{12})$/;
var MAX_TEXT = 500;

/** Overí hodnotenie poslané z webu; vráti riadok do hárka „Hodnotenia“ alebo null. */
function ratingRow(data, now) {
  if (!data || data.type !== 'rating') return null;
  if (data.website) return null; // pole proti robotom – človek ho nevidí a nevyplní
  var id = String(data.id || '');
  var key = String(data.key || '');
  var stars = Number(data.stars);
  if (!/^[0-9a-f]{12}$/.test(id) || !RATING_KEY.test(key)) return null;
  if (!(stars >= 1 && stars <= 5 && Math.round(stars) === stars)) return null;
  var text = String(data.text == null ? '' : data.text).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, MAX_TEXT);
  return [now, id, key, stars, text, false, cut(data.name, 200), cut(data.page, 200)];
}

/**
 * Súhrn hodnotení pre web. rows = hárok „Hodnotenia“ [čas, id, kľúč, hviezdičky, text, schválené, produkt, stránka].
 * Hviezdičky sa započítajú hneď (alebo až po schválení, ak starsNeedApproval), text len po schválení.
 */
function ratingsSummary(rows, starsNeedApproval) {
  var out = {};
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var key = String(r[2] || '').trim();
    var stars = Number(r[3]);
    var approved = r[5] === true || String(r[5]).toUpperCase() === 'TRUE';
    if (!RATING_KEY.test(key) || !(stars >= 1 && stars <= 5)) continue;
    if (starsNeedApproval && !approved) continue;
    var e = out[key] || (out[key] = { count: 0, sum: 0, reviews: [] });
    e.count++;
    e.sum += Math.round(stars);
    var text = String(r[4] || '').trim();
    var d = toDate(r[0]);
    if (approved && text) e.reviews.push({ stars: Math.round(stars), text: text.slice(0, MAX_TEXT), date: d ? d.toISOString().slice(0, 10) : '' });
  }
  Object.keys(out).forEach(function (k) {
    out[k].reviews.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    out[k].reviews = out[k].reviews.slice(0, 20);
  });
  return out;
}

/** Počet hodnotení s textom, ktoré čakajú na schválenie. */
function pendingReviews(rows) {
  var n = 0;
  for (var i = 0; i < rows.length; i++) {
    var approved = rows[i][5] === true || String(rows[i][5]).toUpperCase() === 'TRUE';
    if (!approved && String(rows[i][4] || '').trim()) n++;
  }
  return n;
}

/**
 * Prehľad pre hárok „Prehľad“ (počíta skript, nie vzorce – nezáleží na jazyku tabuľky).
 * clicks = riadky hárka „Prechody“ [čas, id, obchod, produkt, cena, zľava, stránka],
 * sales = riadky hárka „Predaje“ [dátum, sub-ID, obchod, suma, provízia, poznámka].
 * dayKey(date) → text dňa (v Code.gs podľa časového pásma skriptu, napr. „2026-12-22“).
 */
function overview(clicks, sales, now, days, dayKey) {
  var limit = now.getTime() - days * DAY_MS;
  var key = dayKey || function (d) { return d.toISOString().slice(0, 10); };
  var shops = {}, perDay = {}, products = {};
  for (var i = 0; i < clicks.length; i++) {
    var r = clicks[i];
    var d = toDate(r[0]);
    if (!d || !r[1] || d.getTime() < limit) continue;
    var shop = String(r[2] || '–');
    var price = num(r[4]), disc = num(r[5]);
    var s = shops[shop] || (shops[shop] = { n: 0, priceSum: 0, priceN: 0 });
    s.n++;
    if (price !== null) { s.priceSum += price; s.priceN++; }
    var k = key(d);
    perDay[k] = (perDay[k] || 0) + 1;
    var pk = r[1] + '|' + shop;
    var p = products[pk] || (products[pk] = { name: String(r[3] || r[1]), shop: shop, n: 0, priceSum: 0, priceN: 0, discSum: 0, discN: 0 });
    p.n++;
    if (price !== null) { p.priceSum += price; p.priceN++; }
    if (disc !== null) { p.discSum += disc; p.discN++; }
  }
  var bySales = {};
  for (var j = 0; j < sales.length; j++) {
    var q = sales[j];
    if (!toDate(q[0])) continue;
    var sh = String(q[2] || '–');
    var t = bySales[sh] || (bySales[sh] = { n: 0, sum: 0, comm: 0 });
    t.n++;
    t.sum += num(q[3]) || 0;
    t.comm += num(q[4]) || 0;
  }
  var avg = function (sum, n) { return n ? Math.round((sum / n) * 100) / 100 : ''; };
  var byCount = function (a, b) { return b[1] - a[1] || String(a[0]).localeCompare(String(b[0])); };
  return {
    byShop: Object.keys(shops).map(function (k) { return [k, shops[k].n, avg(shops[k].priceSum, shops[k].priceN)]; }).sort(byCount),
    byDay: Object.keys(perDay).sort().reverse().map(function (k) { return [k, perDay[k]]; }),
    top: Object.keys(products)
      .map(function (k) { var p = products[k]; return [p.name, p.shop, p.n, avg(p.priceSum, p.priceN), avg(p.discSum, p.discN)]; })
      .sort(function (a, b) { return b[2] - a[2] || String(a[0]).localeCompare(String(b[0])); })
      .slice(0, 100),
    sales: Object.keys(bySales).map(function (k) { var t = bySales[k]; return [k, t.n, Math.round(t.sum * 100) / 100, Math.round(t.comm * 100) / 100]; }).sort(byCount),
  };
}

/** Podiel z hárka: bunka vo formáte percent dá 0,05; ručne napísané 5 znamená tiež 5 %. */
function share(v) {
  var n = num(v);
  if (n === null || n < 0 || n > 100) return null;
  return n >= 1 ? n / 100 : n;
}

/**
 * Mesačný súhrn len z ostrého webu: [mesiac, obchod, kategória, prechody, priemerná cena, odhad provízie],
 * pri každom mesiaci najprv riadok „Spolu“. Najnovší mesiac je hore, najviac `maxMonths` mesiacov.
 * rates = riadky hárka „Sadzby“ [obchod, kategória, provízia, podiel nákupov, poznámka]; prázdna kategória = celý obchod.
 * Odhad = prechody × priemerná cena × podiel nákupov × provízia. Bez sadzby sa neodhaduje.
 */
function monthly(clicks, rates, monthKey, maxMonths) {
  var norm = function (v) { return String(v == null ? '' : v).trim().toLowerCase(); };
  var table = {};
  rates.forEach(function (r) {
    var commission = share(r[2]), buys = share(r[3]);
    if (norm(r[0]) && commission !== null && buys !== null) table[norm(r[0]) + '|' + norm(r[1])] = commission * buys;
  });
  var rateOf = function (shop, cat) {
    var exact = table[norm(shop) + '|' + norm(cat)];
    return exact === undefined ? table[norm(shop) + '|'] : exact;
  };
  var months = {};
  clicks.forEach(function (r) {
    var d = toDate(r[0]);
    if (!d || !r[1] || !isLive(r[6])) return;
    var m = monthKey(d);
    var groups = months[m] || (months[m] = {});
    var shop = String(r[2] || '–'), cat = String(r[7] || 'neuvedená');
    var g = groups[shop + '|' + cat] || (groups[shop + '|' + cat] = { shop: shop, cat: cat, n: 0, sum: 0, priced: 0 });
    g.n++;
    var price = num(r[4]);
    if (price !== null) { g.sum += price; g.priced++; }
  });
  var round = function (x) { return Math.round(x * 100) / 100; };
  var out = [];
  Object.keys(months).sort().reverse().slice(0, maxMonths).forEach(function (m) {
    var n = 0, sum = 0, priced = 0, total = 0, known = 0, missing = 0;
    var rows = Object.keys(months[m]).map(function (k) {
      var g = months[m][k];
      var rate = rateOf(g.shop, g.cat);
      var avg = g.priced ? g.sum / g.priced : null;
      var estimate = rate === undefined || avg === null ? null : g.n * avg * rate;
      n += g.n; sum += g.sum; priced += g.priced;
      if (estimate === null) missing++; else { total += estimate; known++; }
      return [m, g.shop, g.cat, g.n, avg === null ? '' : round(avg), estimate !== null ? round(estimate) : rate === undefined ? 'chýba sadzba' : 'chýba cena'];
    }).sort(function (a, b) { return b[3] - a[3] || (a[1] + a[2]).localeCompare(b[1] + b[2]); });
    var totalText = !known ? 'chýba sadzba' : missing ? 'aspoň ' + String(round(total)).replace('.', ',') : round(total);
    out.push([m, 'Spolu', '', n, priced ? round(sum / priced) : '', totalText]);
    out = out.concat(rows);
  });
  return out;
}

function toDate(v) {
  if (v === '' || v == null) return null;
  var d = v instanceof Date ? v : new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

function num(v) {
  if (v === '' || v == null) return null;
  var n = typeof v === 'number' ? v : Number(String(v).replace(/\s/g, '').replace(',', '.'));
  return isFinite(n) ? n : null;
}

// ---- Spätná väzba k webu ----

/** Rýchlejšie vyplnený formulár posiela robot. */
var MIN_FILL_MS = 3000;

/**
 * Overí spätnú väzbu poslanú z webu; vráti riadok do hárka „Spätná väzba“ alebo null.
 * [čas, prostredie, hviezdičky, text, e-mail, stránka, zariadenie]
 */
function feedbackRow(data, now) {
  if (!data || data.type !== 'feedback') return null;
  if (data.website) return null; // pole proti robotom
  if (!(Number(data.ms) >= MIN_FILL_MS)) return null;
  var stars = Number(data.stars);
  if (!(stars >= 1 && stars <= 5 && Math.round(stars) === stars)) return null;
  var text = String(data.text == null ? '' : data.text).replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim();
  if (text.length > MAX_TEXT) return null;
  var email = String(data.email || '').trim();
  if (email.length > 100 || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) email = '';
  var page = cut(data.page, 200);
  var width = Math.round(Number(data.width));
  var device = width > 0 && width < 20000 ? (width <= 720 ? 'mobil' : 'počítač') + ' (' + width + ' px)' : '';
  return [now, isLive(page) ? 'Produkcia' : 'UAT', stars, text, email, page, device];
}

/** Text od návštevníka začínajúci =, +, - alebo @ by tabuľka spustila ako vzorec; apostrof z neho spraví obyčajný text. */
function safeRow(row) {
  return row.map(function (v) { return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; });
}

function starsLine(n) {
  return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);
}

/** E-mail majiteľovi o jednej správe. */
function feedbackMail(row) {
  return {
    subject: (row[1] === 'UAT' ? '[UAT] ' : '') + starsLine(row[2]) + ' – nová spätná väzba',
    body: (row[3] || '(bez textu)') + '\n\nE-mail: ' + (row[4] || 'neuvedený') + '\nStránka: ' + row[5] + '\nZariadenie: ' + (row[6] || 'neznáme'),
    replyTo: row[4],
  };
}

/** Týždenný súhrn z riadkov hárka; null = za 7 dní nič neprišlo. */
function weeklyFeedback(rows, now) {
  var limit = now.getTime() - 7 * DAY_MS;
  var list = rows.filter(function (r) { var d = toDate(r[0]); return d && d.getTime() >= limit; });
  if (!list.length) return null;
  var sum = list.reduce(function (a, r) { return a + Number(r[2]); }, 0);
  var avg = String(Math.round((sum / list.length) * 10) / 10).replace('.', ',');
  var texts = list.filter(function (r) { return String(r[3] || '').trim(); }).slice(-10).reverse().map(function (r) {
    return (r[1] === 'UAT' ? '[UAT] ' : '') + starsLine(Number(r[2])) + ' ' + r[3];
  });
  return {
    subject: 'Spätná väzba za týždeň: ' + list.length + '×, priemer ' + avg,
    body: 'Počet: ' + list.length + '\nPriemer: ' + avg + ' z 5\n\n' + (texts.length ? 'Posledné texty:\n\n' + texts.join('\n\n') : 'Nikto nenapísal text.'),
  };
}

/** Čísla riadkov hárka (od 2) starších ako `months` mesiacov, od posledného – v tomto poradí sa dajú bezpečne mazať. */
function expiredRows(rows, now, months) {
  var limit = new Date(now.getTime());
  limit.setMonth(limit.getMonth() - months);
  var out = [];
  for (var i = rows.length - 1; i >= 0; i--) {
    var d = toDate(rows[i][0]);
    if (d && d.getTime() < limit.getTime()) out.push(i + 2);
  }
  return out;
}

if (typeof module !== 'undefined') module.exports = { monthly: monthly, feedbackRow: feedbackRow, safeRow: safeRow, feedbackMail: feedbackMail, weeklyFeedback: weeklyFeedback, expiredRows: expiredRows, clickRow: clickRow, countById: countById, overview: overview, ratingRow: ratingRow, ratingsSummary: ratingsSummary, pendingReviews: pendingReviews };
