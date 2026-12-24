import { useSearchParams, Link } from "react-router-dom";
import { CATEGORIES, PRODUCTS, type CategoryId } from "../data/products";
import { Num, useTitle } from "../ui/bits";
import { ProductCard } from "../ui/ProductCard";

export default function Catalog() {
  useTitle("דגמים");
  const [params, setParams] = useSearchParams();
  const raw = params.get("cat");
  const cat = CATEGORIES.find((c) => c.id === raw)?.id ?? null;
  const shown = PRODUCTS.filter((p) => !cat || p.category === cat);
  const pick = (id: CategoryId | null) => setParams(id ? { cat: id } : {}, { replace: true });
  return (
    <div className="page">
      <div className="page-head">
        <h1>דגמים מוכנים להדפסה</h1>
        <p>כל דגם נפתח בסטודיו עם גודל, צבע ומחיר חי. מעבר עם העכבר מראה מה קורה בפנים באמצע ההדפסה.</p>
      </div>
      <div className="filters" role="group" aria-label="סינון לפי קטגוריה">
        <button type="button" aria-pressed={!cat} onClick={() => pick(null)}>הכול <Num>{PRODUCTS.length}</Num></button>
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => pick(c.id)}>
            {c.name} <Num>{PRODUCTS.filter((p) => p.category === c.id).length}</Num>
          </button>
        ))}
      </div>
      <div className="cards">{shown.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      <p className="catalog-end">לא מצאתם? <Link className="text-link" to="/upload">העלו קובץ משלכם</Link> ונתמחר אותו מיד.</p>
    </div>
  );
}
