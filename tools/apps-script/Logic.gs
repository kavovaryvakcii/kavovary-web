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
  ];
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

if (typeof module !== 'undefined') module.exports = { clickRow: clickRow, countById: countById, overview: overview };
