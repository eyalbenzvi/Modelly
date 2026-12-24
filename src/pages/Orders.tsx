import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { SHIPPING } from "../engine/pricing";
import { STAGES, stageOf, useShop, type Order } from "../state/shop";
import { useStudio } from "../state/studio";
import { formatDate, Icon, Money, Num, toast, useTitle } from "../ui/bits";
import { Thumb } from "../ui/Thumb";
import { describe } from "./Cart";

function useNow() {
  const [now, set] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => set(Date.now()), 10_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function Orders() {
  useTitle("הזמנות");
  const orders = useShop((s) => s.orders);
  const now = useNow();
  return (
    <div className="page narrow">
      <div className="page-head"><h1>ההזמנות שלכם</h1><p>ההזמנות לדוגמה כאן כדי שיהיה מה לראות. מה שתזמינו יופיע למעלה.</p></div>
      <ul className="orders">
        {orders.map((o) => {
          const { index } = stageOf(o, now);
          return (
            <li key={o.id}>
              <Link to={`/orders/${o.id}`}>
                <span className="order-thumbs">{o.lines.slice(0, 3).map((l, i) => <Thumb key={i} source={l.source} config={l.config} />)}</span>
                <span className="order-info">
                  <b>{o.lines.map((l) => l.name).join(", ")}</b>
                  <span><Num>{o.tracking}</Num>{o.sample && " הזמנה לדוגמה"}</span>
                  <span>{o.dueAt > now ? "אצלכם עד " : "הגיעה ב"}{formatDate(o.dueAt)}</span>
                </span>
                <span className="order-state"><b className="chip">{STAGES[index].name}</b><Money value={o.totals.total} /></span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Progress({ order }: { order: Order }) {
  const now = useNow();
  const { index, within } = stageOf(order, now);
  return (
    <ol className="stages">
      {STAGES.map((s, i) => (
        <li key={s.id} className={i < index ? "done" : i === index ? "now" : ""} aria-current={i === index ? "step" : undefined} style={{ "--fill": i < index ? 1 : i === index ? Math.max(0.06, within) : 0 } as React.CSSProperties}>
          <b>{s.name}</b><span>{s.note}</span>
        </li>
      ))}
    </ol>
  );
}

export function OrderPage() {
  const { id } = useParams();
  const fresh = (useLocation().state as { fresh?: boolean } | null)?.fresh;
  const order = useShop((s) => s.orders.find((o) => o.id === id));
  const replace = useStudio((s) => s.replace);
  useTitle(order ? `הזמנה ${order.tracking}` : "הזמנה");
  if (!order) return <div className="empty"><h1>ההזמנה לא נמצאה</h1><p>הזמנות נשמרות רק בדפדפן שבו בוצעו.</p><Link className="btn" to="/orders">לכל ההזמנות</Link></div>;
  return (
    <div className="page order">
      <div className="page-head">
        <h1>{fresh ? "קיבלנו. מתחילים להכין את ההזמנה" : "מעקב הזמנה"}</h1>
        <p>{order.dueAt > Date.now() ? <>אצלכם עד {formatDate(order.dueAt)}</> : <>הגיעה ב{formatDate(order.dueAt)}</>}, {SHIPPING[order.shipping].name}.</p>
      </div>
      <div className="cart-grid">
        <section>
          <div className="tracking">
            <span>מספר מעקב{order.sample ? " לדוגמה" : ""}</span>
            <Num>{order.tracking}</Num>
            <button type="button" className="btn small" onClick={() => navigator.clipboard?.writeText(order.tracking).then(() => toast("מספר המעקב הועתק"), () => toast("ההעתקה נחסמה בדפדפן"))}>העתקה</button>
          </div>
          <Progress order={order} />
        </section>
        <aside className="summary">
          <h2>מה הזמנתם</h2>
          <ul className="mini-lines big">
            {order.lines.map((l, i) => (
              <li key={i}>
                <Thumb source={l.source} config={l.config} alt={l.name} />
                <span><b><bdi>{l.name}</bdi></b><small>{describe(l.config, false)}, <Num>×{l.config.qty}</Num></small><Link className="text-link" to={`/studio/${l.source}`} onClick={() => replace(l.source, l.config)}>להזמין שוב</Link></span>
                <Money value={l.total} />
              </li>
            ))}
          </ul>
          <table className="totals"><tbody>
            {order.totals.couponOff > 0 && <tr><th scope="row">קופון</th><td><Money value={-order.totals.couponOff} /></td></tr>}
            <tr><th scope="row">משלוח</th><td>{order.totals.ship ? <Money value={order.totals.ship} /> : "חינם"}</td></tr>
            <tr className="grand"><th scope="row">סה״כ</th><td><Money value={order.totals.total} /></td></tr>
          </tbody></table>
          <p className="hint"><Icon name="check" size={18} /> הזמנת הדגמה, לא בוצע חיוב.</p>
        </aside>
      </div>
    </div>
  );
}
