import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FINISHES, MATERIALS, SWATCHES } from "../data/materials";
import { PRODUCTS, productById } from "../data/products";
import { loadModel } from "../engine/models";
import { switchMaterial } from "../engine/simple";
import { defaultConfig, useStudio, type Mode } from "../state/studio";
import type { HeroModels } from "../three/Hero3D";
import { Num, Segments, toast, useReducedMotion, useTitle } from "../ui/bits";
import { Boundary } from "../ui/Boundary";
import { Dropzone } from "../ui/Dropzone";
import { ProductCard } from "../ui/ProductCard";
import { renderUrl } from "../ui/Thumb";

const Hero3D = lazy(() => import("../three/Hero3D"));

function HeroScene() {
  const reduced = useReducedMotion();
  const [models, setModels] = useState<HeroModels | null>(null);
  const [failed, setFailed] = useState(false);
  const [layer, setLayer] = useState(0);
  useEffect(() => {
    let alive = true;
    const ids = ["vase", "dino", "planter", "knob", "whale"] as const;
    Promise.all(ids.map(loadModel)).then(
      (list) => alive && setModels(Object.fromEntries(ids.map((id, i) => [id, list[i]])) as HeroModels),
      () => alive && setFailed(true),
    );
    return () => { alive = false; };
  }, []);
  const onLayer = useCallback((t: number) => setLayer(Math.round(t * 1102)), []);
  const still = <img className="hero-still" src={renderUrl("vase", true)} alt="אגרטל באמצע הדפסה" />;
  return (
    <div className="hero-scene">
      {failed ? still : (
        <Boundary fallback={still}>
          <Suspense fallback={null}>{models && <Hero3D models={models} still={reduced} onLayer={onLayer} />}</Suspense>
        </Boundary>
      )}
      {models && layer > 0 && (
        <p className="hero-caption">
          {layer >= 1102 ? "האגרטל מוכן. " : <>שכבה <Num>{layer.toLocaleString("en-US")}</Num> מתוך <Num>1,102</Num>. </>}
          גררו את הסמן הכתום.
        </p>
      )}
    </div>
  );
}

/** The same print said twice: the point of the two modes. */
const SAME: { simple: string; pro: string }[] = [
  { simple: "חזק לעומס", pro: "FDM, ABS / ASA" },
  { simple: "דפנות עבות", pro: "5 Walls, 2.25 mm" },
  { simple: "מילוי צפוף בפנים", pro: "Gyroid 45%" },
  { simple: "קווי הדפסה עדינים", pro: "Layer 0.20 mm" },
  { simple: "נדפיס אותו שוכב, כדי שלא יישבר", pro: "Orientation: Strength" },
];

function TwoLanguages() {
  const [view, setView] = useState<Mode>("simple");
  const navigate = useNavigate();
  const setMode = useStudio((s) => s.setMode);
  return (
    <section className="two">
      <div className="two-art">
        <img src={renderUrl("hook", view === "pro")} alt={view === "pro" ? "וו קיר בחתך, המילוי נראה" : "וו קיר מודפס"} width="720" height="720" loading="lazy" />
      </div>
      <div className="two-text">
        <h2>לא צריך להבין בהדפסה.<br />אפשר, אם רוצים.</h2>
        <p>אומרים לנו מה החפץ צריך לעשות, ואנחנו בוחרים חומר, עובי ומילוי. מי שמכיר את המקצוע פותח את כל הפרמטרים, ושום דבר לא הולך לאיבוד במעבר.</p>
        <Segments label="איך לתאר את ההדפסה" value={view} onChange={setView} options={[{ id: "simple", name: "פשוט" }, { id: "pro", name: "מקצועי" }]} />
        <ul className={`same ${view}`}>
          {SAME.map((row, i) => (
            <li key={row.pro} style={{ "--i": i } as React.CSSProperties}>
              {view === "simple" ? row.simple : <Num>{row.pro}</Num>}
            </li>
          ))}
        </ul>
        <button type="button" className="btn" onClick={() => { setMode(view); navigate("/studio/hook"); }}>לפתוח את הוו בסטודיו</button>
      </div>
    </section>
  );
}

const JOBS = [
  { id: "headphones", minutes: 474, offset: 0.62 },
  { id: "pencup", minutes: 300, offset: 0.31 },
  { id: "whale", minutes: 108, offset: 0.84 },
  { id: "adapter", minutes: 102, offset: 0.12 },
];

/** Simulated queue: each still is revealed bottom up, like the print itself. */
function Workshop() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(t);
  }, []);
  return (
    <section className="workshop">
      <div className="section-head">
        <h2>עכשיו על המדפסות</h2>
        <p>הדמיה של רצפת הייצור. ההתקדמות זזה לפי השעון.</p>
      </div>
      <ul className="jobs">
        {JOBS.map((job) => {
          const p = productById(job.id)!;
          const t = (now / 60000 / job.minutes + job.offset) % 1;
          const left = Math.max(1, Math.round((1 - t) * job.minutes));
          return (
            <li key={job.id}>
              <Link to={`/studio/${job.id}`}>
                <span className="job-art">
                  <img className="ghost" src={renderUrl(job.id)} alt="" loading="lazy" width="360" height="360" />
                  <img src={renderUrl(job.id)} alt="" loading="lazy" width="360" height="360" style={{ clipPath: `inset(${(1 - (0.12 + t * 0.78)) * 100}% 0 0 0)` }} />
                </span>
                <b>{p.name}</b>
                <span className="job-line"><Num>{Math.round(t * 100)}%</Num><span>עוד {left < 60 ? <><Num>{left}</Num> דקות</> : <><Num>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</Num> שעות</>}</span></span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Dark label on light filament, white on dark. */
const darkText = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2;
};

function Strata() {
  const navigate = useNavigate();
  const open = async (id: string, material: (typeof SWATCHES)[number]["materials"][number]) => {
    try {
      const { stats } = await loadModel("vase");
      const s = useStudio.getState();
      const base = s.configs.vase ?? defaultConfig("vase", stats);
      s.replace("vase", switchMaterial({ ...base, tech: MATERIALS[material].tech }, material, { color: id, accent: null }));
      navigate("/studio/vase");
    } catch (e) {
      toast((e as Error).message);
    }
  };
  return (
    <section className="strata-wrap">
      <div className="section-head">
        <h2>{SWATCHES.length} גלילים על המדף</h2>
        <p>לחיצה על שכבה תראה את האגרטל בצבע הזה.</p>
      </div>
      <div className="strata">
        {SWATCHES.map((s, i) => (
          <button key={s.id} type="button" className={s.finish} style={{ "--c": s.hex, "--on": darkText(s.hex) ? "#2b1c16" : "#fff", "--w": `${100 - Math.abs(Math.sin(i * 1.7)) * 9}%` } as React.CSSProperties} onClick={() => void open(s.id, s.materials[0])}>
            <span><b>{s.name}</b><bdi>{FINISHES[s.finish].name}</bdi><bdi>{MATERIALS[s.materials[0]].name}</bdi></span>
          </button>
        ))}
      </div>
    </section>
  );
}

const PICKS = ["planter", "headphones", "octopus", "drillstand", "gclamp", "vase", "robot", "phone"];

export default function Home() {
  useTitle("הדפסה בתלת־ממד לפי הזמנה");
  return (
    <>
      <section className="hero">
        <HeroScene />
        <div className="hero-text">
          <h1>מדפיסים לכם את מה שאין בחנות</h1>
          <p>בוחרים דגם או מעלים קובץ, קובעים גודל וצבע ורואים מחיר סופי מיד. בלי מינימום ובלי לדעת כלום על הדפסה.</p>
          <div className="row">
            <Link className="btn primary big" to="/catalog">לבחור דגם</Link>
            <Link className="btn big" to="/upload">יש לי קובץ</Link>
          </div>
        </div>
      </section>

      <section className="picks">
        <div className="section-head">
          <h2>להתחיל ממשהו שכבר עובד</h2>
          <Link className="text-link" to="/catalog">כל <Num>{PRODUCTS.length}</Num> הדגמים</Link>
        </div>
        <div className="cards">{PICKS.map((id) => <ProductCard key={id} product={productById(id)!} />)}</div>
      </section>

      <TwoLanguages />
      <Workshop />
      <Strata />

      <section className="home-upload">
        <div className="section-head"><h2>יש לכם קובץ? בודקים ומתמחרים כאן ועכשיו</h2></div>
        <Dropzone />
      </section>
    </>
  );
}
