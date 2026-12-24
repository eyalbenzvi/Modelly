import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import prices from "../data/prices.json";
import { CATEGORIES, PRODUCTS, type Product } from "../data/products";
import { searchProducts } from "../data/search";
import { Num, useTitle } from "../ui/bits";
import { ProductCard } from "../ui/ProductCard";

const from = (p: Product) => (prices as Record<string, { from: number }>)[p.id].from;
const SORTS: { id: string; name: string; by?: (a: Product, b: Product) => number }[] = [
  { id: "", name: "מומלץ" },
  { id: "cheap", name: "מהזול ליקר", by: (a, b) => from(a) - from(b) },
  { id: "dear", name: "מהיקר לזול", by: (a, b) => from(b) - from(a) },
];
/** Cards per category on the overview: one row on a wide screen. */
const PEEK = 4;

export default function Catalog() {
  useTitle("דגמים");
  const [params, setParams] = useSearchParams();
  const cat = CATEGORIES.find((c) => c.id === params.get("cat"))?.id ?? null;
  // The box owns its text; the router updates the address a beat later.
  const urlQuery = params.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const [seen, setSeen] = useState(urlQuery);
  if (seen !== urlQuery) {
    setSeen(urlQuery);
    setQuery(urlQuery);
  }
  const sort = SORTS.find((s) => s.id === (params.get("sort") ?? "")) ?? SORTS[0];

  const set = (key: string, value: string | null) =>
    setParams((now) => {
      const next = new URLSearchParams(now);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    }, { replace: true });

  useEffect(() => {
    if (query === urlQuery) return;
    const timer = setTimeout(() => set("q", query), 250);
    return () => clearTimeout(timer);
  });

  const found = useMemo(() => searchProducts(PRODUCTS, query), [query]);
  const inCat = found.filter((p) => !cat || p.category === cat);
  const shown = sort.by ? [...inCat].sort(sort.by) : inCat;
  const overview = !cat && !query.trim() && !sort.by;

  return (
    <div className="page">
      <div className="page-head">
        <h1>דגמים מוכנים להדפסה</h1>
        <p><Num>{PRODUCTS.length}</Num> דגמים. כל אחד נפתח בסטודיו עם גודל, צבע ומחיר חי. מעבר עם העכבר מראה מה קורה בפנים באמצע ההדפסה.</p>
      </div>
      <div className="find">
        <input
          type="search" className="text-input" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="מה מחפשים? למשל: מקדחים, עציץ, חתול" aria-label="חיפוש דגם"
        />
        <label>
          <span>סדר</span>
          <select className="text-input" value={sort.id} onChange={(e) => set("sort", e.target.value)}>
            {SORTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
      </div>
      <div className="filters" role="group" aria-label="סינון לפי קטגוריה">
        <button type="button" aria-pressed={!cat} onClick={() => set("cat", null)}>הכול <Num>{found.length}</Num></button>
        {CATEGORIES.map((c) => {
          const n = found.filter((p) => p.category === c.id).length;
          // While searching, only categories with results are worth a button.
          if (n === 0 && cat !== c.id) return null;
          return <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => set("cat", c.id)}>{c.name} <Num>{n}</Num></button>;
        })}
      </div>

      {overview ? (
        CATEGORIES.map((c) => {
          const list = PRODUCTS.filter((p) => p.category === c.id);
          return (
            <section key={c.id} className="shelf" aria-label={c.name}>
              <div className="shelf-head">
                <h2>{c.name}</h2>
                <button type="button" className="text-link" onClick={() => { set("cat", c.id); scrollTo({ top: 0 }); }}>כל <Num>{list.length}</Num> הדגמים</button>
              </div>
              <div className="cards">{list.slice(0, PEEK).map((p) => <ProductCard key={p.id} product={p} />)}</div>
            </section>
          );
        })
      ) : shown.length > 0 ? (
        <div className="cards">{shown.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      ) : (
        <div className="none" role="status">
          <h2>לא מצאנו {query.trim() ? <>״{query.trim()}״</> : "דגמים"}{cat && found.length > 0 ? " בקטגוריה הזו" : ""}</h2>
          <div className="row">
            {cat && found.length > 0 && <button type="button" className="btn primary" onClick={() => set("cat", null)}>להראות <Num>{found.length}</Num> מכל הקטגוריות</button>}
            <button type="button" className="btn" onClick={() => { setQuery(""); setParams({}, { replace: true }); }}>לנקות את החיפוש</button>
          </div>
        </div>
      )}
      <p className="catalog-end">לא מצאתם? <Link className="text-link" to="/upload">העלו קובץ משלכם</Link> ונתמחר אותו מיד.</p>
    </div>
  );
}
