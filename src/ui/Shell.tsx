import { useEffect } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useShop } from "../state/shop";
import { Icon, Toasts, useToasts } from "./bits";
import { Logo } from "./Logo";

export function Shell() {
  const count = useShop((s) => s.cart.reduce((n, c) => n + c.config.qty, 0));
  const { pathname } = useLocation();
  const studio = pathname.startsWith("/studio");
  useEffect(() => {
    // Braces matter: newer browsers return a promise here.
    window.scrollTo(0, 0);
    useToasts.setState({ list: [] });
  }, [pathname]);
  return (
    <div className={studio ? "app in-studio" : "app"}>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }}>דילוג לתוכן</a>
      <header className="top">
        <Link to="/" aria-label="Modelly, לעמוד הבית"><Logo /></Link>
        <nav aria-label="ראשי">
          <NavLink to="/catalog">דגמים</NavLink>
          <NavLink to="/upload">העלאת קובץ</NavLink>
          <NavLink to="/orders">הזמנות</NavLink>
        </nav>
        <Link to="/cart" className="bag" aria-label={`סל הקניות, ${count} פריטים`}>
          <Icon name="bag" size={22} />
          <span className="bag-word">סל</span>
          {count > 0 && <Num2 n={count} />}
        </Link>
      </header>
      <main id="main" tabIndex={-1}><Outlet /></main>
      {!studio && (
        <footer className="foot">
          <Logo />
          <p>Modelly מדפיסה לפי הזמנה, על בסיס יכולות הייצור של LMI.</p>
          <p className="foot-demo">זה אתר הדגמה: אין חיוב, אין משלוח, והכול נשמר רק בדפדפן שלכם.</p>
        </footer>
      )}
      <Toasts />
    </div>
  );
}

const Num2 = ({ n }: { n: number }) => <span className="bag-count num" key={n}>{n}</span>;
