import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { lineQuote, useShop } from "../state/shop";
import { Money, Num, useTitle } from "../ui/bits";
import { Thumb } from "../ui/Thumb";
import { Shipping, Summary, useTotals } from "./Cart";

const EMPTY = { name: "", phone: "", email: "", city: "", street: "" };
type Fields = typeof EMPTY;
const SAMPLE: Fields = { name: "נועם לדוגמה", phone: "050-0000000", email: "noam@example.com", city: "תל אביב", street: "הדוגמה 12" };

function problems(f: Fields, needsAddress: boolean): Partial<Fields> {
  const e: Partial<Fields> = {};
  if (f.name.trim().length < 2) e.name = "צריך שם כדי לדעת למי למסור";
  if (!/^0\d{1,2}-?\d{7}$/.test(f.phone.trim())) e.phone = "מספר ישראלי, למשל 050-0000000";
  if (!/^\S+@\S+\.\S{2,}$/.test(f.email.trim())) e.email = "כתובת שאפשר לשלוח אליה מעקב";
  if (needsAddress && f.city.trim().length < 2) e.city = "לאיזו עיר לשלוח?";
  if (needsAddress && f.street.trim().length < 3) e.street = "רחוב ומספר בית";
  return e;
}

export function Checkout() {
  useTitle("סיום הזמנה");
  const { cart, shipping, place } = useShop();
  const { totals } = useTotals();
  const navigate = useNavigate();
  const [f, setF] = useState<Fields>(EMPTY);
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const needsAddress = shipping !== "pickup";
  const errors = problems(f, needsAddress);
  if (cart.length === 0 && !sending) return <Navigate to="/cart" replace />;

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    const first = Object.keys(errors)[0];
    if (first) {
      (e.currentTarget.elements.namedItem(first) as HTMLInputElement | null)?.focus();
      return;
    }
    setSending(true);
    setTimeout(() => {
      const order = place({ name: f.name.trim(), city: needsAddress ? f.city.trim() : "" });
      navigate(`/orders/${order.id}`, { replace: true, state: { fresh: true } });
    }, 700);
  };
  const field = (key: keyof Fields, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="form-field">
      <label htmlFor={key}>{label}</label>
      <input
        id={key} name={key} className="text-input" value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })}
        aria-invalid={tried && !!errors[key]} aria-describedby={tried && errors[key] ? `${key}-error` : undefined} {...extra}
      />
      {tried && errors[key] && <p className="field-error" id={`${key}-error`}>{errors[key]}</p>}
    </div>
  );

  return (
    <div className="page cart">
      <div className="page-head"><h1>סיום הזמנה</h1></div>
      <div className="cart-grid">
        <form id="checkout" className="checkout" onSubmit={submit} noValidate>
          <div className="notice">
            <p>זו הדגמה: לא נשלח כלום ולא מחייבים. אפשר למלא פרטים לדוגמה.</p>
            <button type="button" className="btn small" onClick={() => setF(SAMPLE)}>למלא לדוגמה</button>
          </div>
          <h2>איך זה מגיע אליכם</h2>
          <Shipping />
          <h2>למי ולאן</h2>
          <div className="form-grid">
            {field("name", "שם מלא", { autoComplete: "name" })}
            {field("phone", "טלפון", { autoComplete: "tel", inputMode: "tel", dir: "ltr" })}
            {field("email", "אימייל", { autoComplete: "email", inputMode: "email", dir: "ltr" })}
            {needsAddress && field("city", "עיר", { autoComplete: "address-level2" })}
            {needsAddress && field("street", shipping === "locker" ? "כתובת, למציאת הלוקר הקרוב" : "רחוב ומספר", { autoComplete: "street-address" })}
          </div>
          <h2>תשלום</h2>
          <p className="demo-pay"><b>תשלום הדגמה</b><span>לא מבקשים פרטי אשראי. לחיצה על הכפתור יוצרת הזמנה עם מספר מעקב מדומה.</span></p>
        </form>
        <Summary items={(
          <ul className="mini-lines">
            {cart.map((c) => <li key={c.id}><Thumb source={c.source} config={c.config} /><span><bdi>{c.name}</bdi></span><Num>×{c.config.qty}</Num><Money value={lineQuote(c).total} /></li>)}
          </ul>
        )}>
          <button type="submit" form="checkout" className="btn primary big wide" disabled={sending}>{sending ? "רושמים את ההזמנה" : <span>להזמין ב-<Money value={totals.total} /></span>}</button>
        </Summary>
      </div>
    </div>
  );
}
