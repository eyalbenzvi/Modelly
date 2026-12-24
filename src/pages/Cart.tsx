import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MATERIALS, swatch, swatchesFor, TECHS } from "../data/materials";
import type { PrintConfig } from "../data/types";
import { addWorkdays, FREE_SHIPPING_FROM, COUPONS, orderTotals, SHIPPING, type ShippingId } from "../engine/pricing";
import { closestPurpose, PURPOSES } from "../engine/simple";
import { lineQuote, useShop, type CartItem } from "../state/shop";
import { useStudio } from "../state/studio";
import { formatDate, Icon, Money, money, Num, Spool, Stepper, toast, useTitle } from "../ui/bits";
import { Thumb } from "../ui/Thumb";
import { productById, PRODUCTS } from "../data/products";
import { ProductCard } from "../ui/ProductCard";

export function describe(config: PrintConfig, pro: boolean) {
  return pro
    ? `${TECHS[config.tech].name}, ${MATERIALS[config.material].name}, ${config.layer} mm${TECHS[config.tech].parametric ? `, ${config.infill}% ${config.pattern}` : ""}`
    : PURPOSES.find((p) => p.id === closestPurpose(config))!.name;
}

function Line({ item }: { item: CartItem }) {
  const { update, remove } = useShop();
  const mode = useStudio((s) => s.mode);
  const replace = useStudio((s) => s.replace);
  const navigate = useNavigate();
  const [open, setOpen] = useState<"color" | "accent" | null>(null);
  const q = lineQuote(item);
  const d = q.estimate.dims;
  const { config } = item;
  const part = productById(item.source)?.accentLabel ?? "החלק התחתון";
  return (
    <li className="line">
      <Thumb source={item.source} config={config} alt={item.name} />
      <div className="line-main">
        <h2><bdi>{item.name}</bdi></h2>
        <p className="line-spec"><bdi>{describe(config, mode === "pro")}</bdi><Num>{d.x.toFixed(0)}×{d.y.toFixed(0)}×{d.z.toFixed(0)} mm</Num></p>
        <div className="line-colors">
          <button type="button" className="color-btn" aria-expanded={open === "color"} onClick={() => setOpen(open === "color" ? null : "color")}>
            <Spool id={config.color} size={22} /> {swatch(config.color).name} <Icon name="chevron" size={16} />
          </button>
          {config.accent && (
            <button type="button" className="color-btn" aria-expanded={open === "accent"} onClick={() => setOpen(open === "accent" ? null : "accent")}>
              <Spool id={config.accent} size={22} /> {part}: {swatch(config.accent).name} <Icon name="chevron" size={16} />
            </button>
          )}
        </div>
        {open && (
          <div className="swatch-row" role="group" aria-label="החלפת צבע">
            {swatchesFor(config.material).map((s) => (
              <button key={s.id} type="button" title={s.name} aria-label={s.name} aria-pressed={config[open] === s.id} onClick={() => update(item.id, { [open]: s.id })}>
                <Spool id={s.id} />
              </button>
            ))}
          </div>
        )}
        <div className="line-actions">
          <button type="button" className="text-link" onClick={() => { replace(item.source, config); navigate(`/studio/${item.source}`); }}>עריכה בסטודיו</button>
          <button type="button" className="text-link" onClick={() => { const undo = remove(item.id); toast(`${item.name} הוסר מהסל`, { label: "ביטול", run: undo }); }}>הסרה</button>
        </div>
      </div>
      <div className="line-end">
        <Money value={q.total} className="line-price" />
        <small>{config.qty > 1 ? <><Num>{money(q.unit)}</Num> ליחידה{q.discount > 0 && <>, <Num>-{Math.round(q.discount * 100)}%</Num></>}</> : "כולל הכנה"}</small>
        <Stepper label={`כמות של ${item.name}`} value={config.qty} onChange={(qty) => update(item.id, { qty })} />
      </div>
    </li>
  );
}

export function useTotals() {
  const { cart, shipping, coupon } = useShop();
  const quotes = cart.map(lineQuote);
  const totals = orderTotals(quotes.map((q) => q.total), shipping, coupon);
  const days = quotes.length ? Math.max(...quotes.map((q) => q.days)) + SHIPPING[shipping].days : 0;
  return { totals, days };
}

/** Delivery choice: in the summary on the cart, in the form on checkout. */
export function Shipping({ legend }: { legend?: string }) {
  const { shipping, setShipping } = useShop();
  const { totals } = useTotals();
  return (
    <fieldset className="shipping">
      {legend && <legend>{legend}</legend>}
      {(Object.keys(SHIPPING) as ShippingId[]).map((id) => (
        <label key={id}>
          <input type="radio" name="shipping" checked={shipping === id} onChange={() => setShipping(id)} />
          <span><b>{SHIPPING[id].name}</b><small>{SHIPPING[id].note}</small></span>
          <Num>{SHIPPING[id].price === 0 || (id === "locker" && totals.items - totals.couponOff >= FREE_SHIPPING_FROM) ? "₪0" : `₪${SHIPPING[id].price}`}</Num>
        </label>
      ))}
    </fieldset>
  );
}

export function Summary({ children, items }: { children?: React.ReactNode; items?: React.ReactNode }) {
  const { cart, shipping, coupon, applyCoupon, clearCoupon } = useShop();
  const { totals, days } = useTotals();
  const [code, setCode] = useState("");
  const [bad, setBad] = useState(false);
  const pieces = cart.reduce((n, c) => n + c.config.qty, 0);
  const toFree = FREE_SHIPPING_FROM - (totals.items - totals.couponOff);
  return (
    <aside className="summary" aria-label="סיכום הזמנה">
      <h2>סיכום</h2>
      {items ?? <Shipping legend="איך זה מגיע אליכם" />}
      {shipping === "locker" && toFree > 0 && !COUPONS[coupon ?? ""]?.freeShipping && <p className="hint">עוד <Num>{money(toFree)}</Num> והמשלוח ללוקר חינם.</p>}
      {coupon ? (
        <p className="coupon-on"><Icon name="check" size={18} /> <Num>{coupon}</Num> {COUPONS[coupon].note}<button type="button" className="text-link" onClick={clearCoupon}>הסרה</button></p>
      ) : (
        <form className="coupon" onSubmit={(e) => { e.preventDefault(); const ok = applyCoupon(code); setBad(!ok); if (ok) setCode(""); }}>
          <label htmlFor="coupon">קוד קופון</label>
          <div><input id="coupon" className="text-input num" dir="ltr" value={code} placeholder="MODELLY10" aria-invalid={bad} onChange={(e) => { setCode(e.target.value); setBad(false); }} /><button className="btn small" type="submit" disabled={!code.trim()}>הפעלה</button></div>
          {bad && <p className="field-error" role="alert">הקוד לא מוכר. בדמו עובדים <Num>MODELLY10</Num> ו-<Num>SHIPFREE</Num>.</p>}
        </form>
      )}
      <table className="totals">
        <tbody>
          <tr><th scope="row"><Num>{pieces}</Num> פריטים</th><td><Money value={totals.items} /></td></tr>
          {totals.couponOff > 0 && <tr><th scope="row">קופון</th><td><Money value={-totals.couponOff} /></td></tr>}
          <tr><th scope="row">משלוח</th><td>{totals.ship ? <Money value={totals.ship} /> : "חינם"}</td></tr>
          <tr className="grand"><th scope="row">לתשלום</th><td><Money value={totals.total} /></td></tr>
          <tr className="vat"><th scope="row">מתוכם מע״מ</th><td><Money value={totals.vat} /></td></tr>
        </tbody>
      </table>
      {cart.length > 0 && <p className="hint"><Icon name="truck" size={18} /> אצלכם עד {formatDate(addWorkdays(new Date(), days))}</p>}
      {children}
    </aside>
  );
}

export default function Cart() {
  useTitle("סל הקניות");
  const cart = useShop((s) => s.cart);
  if (cart.length === 0) {
    return (
      <div className="page">
        <div className="page-head">
          <h1>הסל עוד ריק</h1>
          <p>אפשר להתחיל מאחד האלה, או <Link className="text-link" to="/upload">להעלות קובץ</Link>.</p>
        </div>
        <div className="cards">{PRODUCTS.filter((p) => ["whale", "cables", "vase", "planter"].includes(p.id)).map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </div>
    );
  }
  return (
    <div className="page cart">
      <div className="page-head"><h1>סל הקניות</h1></div>
      <div className="cart-grid">
        <ul className="lines">{cart.map((item) => <Line key={item.id} item={item} />)}</ul>
        <Summary><Link className="btn primary big wide" to="/checkout">להמשך הזמנה</Link></Summary>
      </div>
    </div>
  );
}
