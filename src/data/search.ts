/** Catalogue search: every typed word has to appear somewhere in the product. */
import { CATEGORIES, type Product } from "./products";

const FINALS: Record<string, string> = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };
const clean = (s: string) =>
  s.toLowerCase().replace(/[֑-ׇ"'׳״]/g, "").replace(/[ךםןףץ]/g, (c) => FINALS[c]).replace(/[^\p{L}\p{N}/.]+/gu, " ").trim();
/** "ברגים" should find "בורג" style tags too, so plural endings are dropped. */
const stem = (w: string) => (w.length > 4 ? w.replace(/(ימ|ות)$/, "") : w);

const index = new WeakMap<Product, { name: string; all: string }>();
function entry(p: Product) {
  let e = index.get(p);
  if (!e) {
    const category = CATEGORIES.find((c) => c.id === p.category)?.name ?? "";
    e = { name: clean(p.name), all: clean([p.name, p.line, p.story, p.tags ?? "", category, p.id].join(" ")) };
    index.set(p, e);
  }
  return e;
}

export function searchProducts(products: Product[], query: string): Product[] {
  const words = clean(query).split(" ").filter(Boolean).map(stem);
  if (!words.length) return products;
  const hits = products.filter((p) => words.every((w) => entry(p).all.includes(w)));
  // A match in the name comes before one in the description.
  const rank = (p: Product) => (words.every((w) => entry(p).name.includes(w)) ? 0 : 1);
  return hits.sort((a, b) => rank(a) - rank(b));
}
