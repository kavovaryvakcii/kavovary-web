// Čítanie XML feedov (Heureka SHOPITEM aj Google Merchant item) – port zaznamy_xml z generate.py.
// Celý feed sa prejde raz parserom sax; strom sa skladá len pre jednotlivé položky,
// takže ani 80 MB feed Tchiba nezaberie veľa pamäte.
import sax from 'sax';
import { currencyFromText, parsePrice, plainText } from './normalize.ts';

export interface FeedRecord {
  name: string;
  url: string;
  img: string;
  brand: string;
  category: string;
  /** google_product_category (text alebo číselné ID) */
  googleCategory: string;
  sale: number;
  reg: number;
  currency: string;
  itemId: string;
  ean: string;
  mpn: string;
  groupId: string;
  description: string;
  params: Record<string, string>;
}

interface Node {
  name: string; // lokálny názov bez menného priestoru, malými písmenami
  attrs: Record<string, string>;
  text: string; // text pred prvým potomkom (ako ElementTree .text)
  children: Node[];
}

/** clean_xml: neznáme entity (&nbsp; …) a riadiace znaky by rozbili XML. */
export function cleanXml(text: string): string {
  return text
    .replace(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/g, '&amp;')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
    .replace(/^\uFEFF/, '');
}

const localName = (tag: string) => tag.slice(tag.lastIndexOf(':') + 1).toLowerCase();

function* iter(node: Node): Generator<Node> {
  yield node;
  for (const ch of node.children) yield* iter(ch);
}

/** text_of: vlastný text, inak text prvého potomka, ktorý nejaký má. */
function textOf(el: Node): string {
  const t = el.text.trim();
  if (t) return t;
  for (const sub of iter(el)) {
    if (sub !== el && sub.text.trim()) return sub.text.trim();
  }
  return '';
}

/** najdi_text: najprv priami potomkovia položky, potom hlbšie. */
export function findText(item: Node, names: string[]): string {
  const nm = new Set(names);
  for (const ch of item.children) {
    if (nm.has(ch.name)) {
      const t = textOf(ch);
      if (t) return t;
    }
  }
  for (const el of iter(item)) {
    if (el === item) continue;
    if (nm.has(el.name)) {
      const t = textOf(el);
      if (t) return t;
    }
  }
  return '';
}

function findElement(item: Node, names: string[]): Node | null {
  const nm = new Set(names);
  for (const el of iter(item)) {
    if (el !== item && nm.has(el.name) && textOf(el)) return el;
  }
  return null;
}

function heurekaParams(item: Node): Record<string, string> {
  const out: Record<string, string> = {};
  for (const ch of item.children) {
    if (ch.name !== 'param') continue;
    const name = findText(ch, ['param_name']);
    const val = findText(ch, ['val']);
    if (name && val && !(name in out)) out[name] = val;
  }
  return out;
}

export function toRecord(item: Node): FeedRecord {
  const priceText = findText(item, ['sale_price', 'price_vat', 'price']);
  const pe = findElement(item, ['price', 'price_vat', 'sale_price']);
  const currency = (
    findText(item, ['currency', 'currency_code', 'currencycode']) ||
    (pe ? (pe.attrs.currency ?? '') : '') ||
    currencyFromText(priceText)
  ).toUpperCase();
  return {
    name: findText(item, ['productname', 'product', 'title', 'name']),
    url: findText(item, ['url', 'link', 'producturl', 'product_url']),
    img: findText(item, ['imgurl', 'image_link', 'imageurl', 'image_url', 'productimage', 'image']),
    brand: findText(item, ['brand', 'manufacturer']),
    category:
      findText(item, ['product_type']) ||
      findText(item, ['categorytext']) ||
      findText(item, ['categories']) ||
      findText(item, ['google_product_category']),
    googleCategory: findText(item, ['google_product_category']),
    sale: parsePrice(findText(item, ['sale_price', 'price_vat'])),
    reg: parsePrice(
      findText(item, ['price_before_discount', 'old_price', 'standard_price', 'rrp', 'previousprice', 'oldprice', 'price']),
    ),
    currency,
    itemId: findText(item, ['item_id', 'id']),
    ean: findText(item, ['ean', 'gtin']),
    mpn: findText(item, ['mpn', 'productno']),
    groupId: findText(item, ['item_group_id', 'itemgroup_id']),
    description: plainText(findText(item, ['description'])),
    params: heurekaParams(item),
  };
}

export interface ParseResult {
  items: number;
  records: FeedRecord[];
  /** Na skladom – položky s availability "out…" alebo instock=false sú vynechané. */
  inStock: FeedRecord[];
}

function isOutOfStock(item: Node): boolean {
  const avail = findText(item, ['availability']).toLowerCase();
  const instock = findText(item, ['instock', 'in_stock']).toLowerCase();
  return avail.includes('out') || ['false', '0', 'no', 'nie'].includes(instock);
}

/** Prečíta XML feed. Hádže chybu, ak XML nie je platné (ako ET.fromstring). */
export function parseFeed(xml: string): ParseResult {
  const parser = sax.parser(true, { trim: false, normalize: false, position: false });
  const stack: (Node | null)[] = []; // null = prvok mimo položky (neukladá sa)
  const itemNodes: Node[] = [];
  const productNodes: Node[] = [];

  parser.onopentag = (tag) => {
    const name = localName(tag.name);
    const parent = stack.length ? stack[stack.length - 1] : null;
    const isItem = name === 'shopitem' || name === 'item' || name === 'product';
    if (parent || isItem) {
      const attrs: Record<string, string> = {};
      for (const [k, v] of Object.entries(tag.attributes)) attrs[localName(k)] = String(v);
      const node: Node = { name, attrs, text: '', children: [] };
      if (parent) parent.children.push(node);
      stack.push(node);
    } else {
      stack.push(null);
    }
  };
  const onText = (t: string) => {
    const node = stack.length ? stack[stack.length - 1] : null;
    if (node && node.children.length === 0) node.text += t;
  };
  parser.ontext = onText;
  parser.oncdata = onText;
  parser.onclosetag = () => {
    const node = stack.pop();
    if (!node) return;
    if (node.name === 'shopitem' || node.name === 'item') itemNodes.push(node);
    else if (node.name === 'product') productNodes.push(node);
  };
  parser.write(cleanXml(xml)).close();

  // Poradie ako root.iter() v Pythone: podľa začiatku prvku v dokumente.
  // Vnorené položky sa uzavrú skôr ako vonkajšie – pre bežné feedy na tom nezáleží.
  const nodes = itemNodes.length ? itemNodes : productNodes;
  const records: FeedRecord[] = [];
  const inStock: FeedRecord[] = [];
  for (const n of nodes) {
    const r = toRecord(n);
    records.push(r);
    if (!isOutOfStock(n)) inStock.push(r);
  }
  return { items: nodes.length, records, inStock };
}
