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

if (typeof module !== 'undefined') module.exports = { clickRow: clickRow, countById: countById };
