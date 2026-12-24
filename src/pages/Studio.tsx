import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { productById } from "../data/products";
import type { PrintConfig } from "../data/types";
import { MATERIALS } from "../data/materials";
import { canOrder, diagnose, type Mark } from "../engine/diagnostics";
import { addWorkdays, nextTier, quote } from "../engine/pricing";
import { decodeConfig, encodeConfig, quoteDocument } from "../engine/share";
import { useShop } from "../state/shop";
import { nameOf, useStudio } from "../state/studio";
import { formatDate, Icon, Money, money, Num, Segments, Slider, toast, useReducedMotion, useTitle } from "../ui/bits";
import { ImportFailure, useImport } from "../ui/Dropzone";
import { Boundary } from "../ui/Boundary";
import { renderUrl } from "../ui/Thumb";
import { useModel } from "../ui/useModel";
import { Checkup } from "./studio/Checkup";
import { ProPanel } from "./studio/ProPanel";
import { SimplePanel } from "./studio/SimplePanel";

const Studio3D = lazy(() => import("../three/Studio3D"));

export default function Studio() {
  const { source = "headphones" } = useParams();
  return <StudioFor key={source} source={source} />;
}

function StudioFor({ source }: { source: string }) {
  const [version, setVersion] = useState(0);
  const { model, error } = useModel(source, version);
  const [params, setParams] = useSearchParams();
  const { mode, setMode, ensure, replace, patch } = useStudio();
  const config = useStudio((s) => s.configs[source]);
  const accepted = useStudio((s) => s.accepted[source]);
  const add = useShop((s) => s.add);
  const navigate = useNavigate();
  const drop = useImport();
  const reduced = useReducedMotion();
  const product = productById(source);
  const name = nameOf(source);
  useTitle(name);

  const [progress, setProgress] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [overhang, setOverhang] = useState(false);
  const [mark, setMark] = useState<Mark | null>(null);
  const [compare, setCompare] = useState(false);
  const [priceOpen, setPriceOpen] = useState(false);

  const shared = params.get("c");
  useEffect(() => {
    if (!model) return;
    if (shared) {
      const c = decodeConfig(shared);
      if (c) {
        replace(source, c);
        toast("טענו את ההגדרות מהקישור");
      } else {
        toast("הקישור פגום, אז פתחנו את הדגם בהגדרות רגילות");
      }
      setParams({}, { replace: true });
    }
    ensure(source, model.stats);
  }, [model, shared, source, ensure, replace, setParams]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.06, (now - last) / 1000);
      last = now;
      setProgress((p) => Math.min(1, p + dt / 6));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  useEffect(() => {
    if (playing && progress >= 1) setPlaying(false);
  }, [playing, progress]);

  const q = useMemo(() => (model && config ? quote(model.stats, config) : null), [model, config]);
  const findings = useMemo(() => (model && config && q ? diagnose(model.stats, config, q.estimate, { catalogue: !!product, accepted }) : []), [model, config, q, product, accepted]);
  // The mark goes away with the problem it points at.
  const marked = mark && findings.some((f) => f.mark === mark && f.level !== "ok") ? mark : null;
  const pro = mode === "pro";

  const maxScale = q ? Math.min(q.estimate.maxScale, Math.max(3, q.estimate.maxScale * 0.6)) : 1;
  const setScale = useCallback(
    (scale: number) => patch(source, { scale: Math.round(Math.min(maxScale, Math.max(0.1, scale)) * 1000) / 1000 }),
    [patch, source, maxScale],
  );
  const poseHeight = model && config ? model.stats.orientations[pro ? config.orientation : "asis"].dims.z : 1;
  const onHeight = useCallback((mm: number) => setScale(mm / poseHeight), [setScale, poseHeight]);

  if (error) {
    return (
      <div className="empty">
        <h1>לא הצלחנו לפתוח את הדגם</h1>
        <p>{error}</p>
        <div className="row"><Link className="btn primary" to="/upload">העלאת קובץ</Link><Link className="btn" to="/catalog">לכל הדגמים</Link></div>
      </div>
    );
  }

  const ready = !!model && !!config && !!q;
  const orderable = ready && canOrder(findings);
  const stopper = findings.find((f) => f.level === "stop");

  const addToCart = () => {
    if (!ready) return;
    add({ source, name, config, stats: model.stats });
    toast(`${name} נוסף לסל`, { label: "לסל", run: () => navigate("/cart") });
  };

  return (
    <div
      className={`studio ${pro ? "is-pro" : "is-simple"}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); void drop.take(e.dataTransfer.files[0]); }}
    >
      <section className="stage" aria-label={`תצוגת תלת־ממד של ${name}`}>
        <div className="stage-canvas">
          {ready ? (
            <Boundary fallback={product ? <img className="stage-still" src={renderUrl(source)} alt={name} /> : <p className="stage-msg">הדפדפן לא מצליח להציג תלת־ממד, אבל המחיר והניתוח פעילים.</p>}>
              <Suspense fallback={<StageWait source={product ? source : null} />}>
                <Studio3D
                  source={source} model={model} config={config} printPose={pro} progress={progress}
                  overhang={marked === "overhang" || (pro && overhang)} mark={marked === "overhang" ? null : marked} minWall={MATERIALS[config.material].minWall} compare={compare} yaw={-(product?.yaw ?? 0.6)} onHeight={onHeight}
                />
              </Suspense>
            </Boundary>
          ) : <StageWait source={product ? source : null} />}
        </div>
        {marked && (
          <p className="stage-mark" role="status">
            <i /> {marked === "walls" ? "באדום: הדפנות הדקות מדי" : marked === "mesh" ? "באדום: הקצוות שנשארו פתוחים" : "מסומן: אזורים שתלויים באוויר"}
            <button type="button" className="text-link" onClick={() => setMark(null)}>להסתיר</button>
          </p>
        )}
        <div className="stage-tools">
          <button
            type="button" className="icon-btn" aria-label={playing ? "עצירה" : "לראות איך זה מודפס"}
            onClick={() => {
              if (playing) return setPlaying(false);
              if (reduced) return setProgress((p) => (p >= 1 ? 0.5 : 1));
              if (progress >= 1) setProgress(0.02);
              setPlaying(true);
            }}
          >
            <Icon name={playing ? "pause" : "play"} />
          </button>
          <div className="stage-scrub">
            <span>{pro && q ? <>שכבה <Num>{Math.max(1, Math.round(q.estimate.layers * progress)).toLocaleString("en-US")}/{q.estimate.layers.toLocaleString("en-US")}</Num></> : "הצצה פנימה"}</span>
            <Slider label="כמה מהדגם כבר מודפס" value={Math.round(progress * 100)} min={2} max={100} step={1} format={(v) => `${v}%`} onChange={(v) => { setPlaying(false); setProgress(v / 100); }} />
          </div>
          <button type="button" className="chip-btn" aria-pressed={compare} onClick={() => setCompare(!compare)}>להשוות לכרטיס אשראי</button>
          {pro && <button type="button" className="chip-btn" aria-pressed={overhang} onClick={() => setOverhang(!overhang)}>סימון Overhang</button>}
        </div>
        <p className="stage-hint">גררו את הסמן הכתום כדי לשנות גודל, ואת הרקע כדי לסובב</p>
      </section>

      <section className="panel" aria-label="התאמה והזמנה">
        <div className="panel-head">
          <div className="panel-title">
            <h1>{name}</h1>
            <Link to={product ? "/catalog" : "/upload"} className="text-link">{product ? "דגם אחר" : "קובץ אחר"}</Link>
          </div>
          {product && <p className="panel-line">{product.line}</p>}
          <Segments
            className="mode" label="רמת פירוט" value={mode} onChange={setMode}
            options={[
              { id: "simple", name: "פשוט", note: "מומלץ לרוב האנשים" },
              { id: "pro", name: "מקצועי", note: "כל פרמטרי הייצור" },
            ]}
          />
        </div>

        {drop.error && <ImportFailure failure={drop.error} onClose={drop.clear} />}
        {ready && (
          <Checkup
            source={source} name={name} model={model} config={config} findings={findings} total={q.total} product={!!product}
            mark={marked} onMark={setMark} onModel={() => setVersion((v) => v + 1)}
          />
        )}

        {ready ? (
          pro
            ? <ProPanel source={source} stats={model.stats} config={config} q={q} findings={findings} setScale={setScale} maxScale={maxScale} />
            : <SimplePanel source={source} stats={model.stats} config={config} q={q} findings={findings} setScale={setScale} maxScale={maxScale} />
        ) : <div className="panel-wait" aria-busy="true"><i /><i /><i /></div>}

        {ready && <Share source={source} name={name} config={config} product={!source.startsWith("u-")} pro={pro} q={q} />}

        <div className="buy">
          {priceOpen && q && (
            <div className="buy-lines" id="price-lines">
              <table>
                <tbody>
                  {q.lines.map((l) => (
                    <tr key={l.id}><th scope="row">{l.label}<small><bdi>{l.detail}</bdi></small></th><td><Money value={l.amount} /></td></tr>
                  ))}
                </tbody>
              </table>
              {config && nextTier(config.qty) && (
                <p>מ-<Num>{nextTier(config.qty)!.from}</Num> יחידות מקבלים <Num>{Math.round(nextTier(config.qty)!.off * 100)}%</Num> הנחה.</p>
              )}
            </div>
          )}
          {stopper && <p className="buy-stop"><Icon name="stop" size={18} /> {stopper.title}{stopper.title.endsWith("?") ? "" : "."} <button type="button" className="text-link" onClick={() => document.getElementById("checkup")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" })}>לפתרונות</button></p>}
          <div className="buy-row">
            <button type="button" className="buy-price" aria-expanded={priceOpen} aria-controls="price-lines" onClick={() => setPriceOpen(!priceOpen)}>
              <span className="buy-total" aria-live="polite">{q ? <Money value={q.total} /> : <Num>₪ ...</Num>}</span>
              <span className="buy-sub">
                {q && config ? (config.qty > 1 ? <><Num>{money(q.unit)}</Num> ליחידה</> : "כולל מע״מ") : "מחשבים"}
                <Icon name="chevron" size={16} />
              </span>
            </button>
            <button type="button" className="btn primary big" disabled={!orderable} onClick={addToCart}>הוספה לסל</button>
          </div>
          {q && <p className="buy-eta">יוצא מהסטודיו עד {formatDate(addWorkdays(new Date(), q.days))}</p>}
        </div>
      </section>
    </div>
  );
}

function StageWait({ source }: { source: string | null }) {
  return <div className="stage-wait">{source ? <img src={renderUrl(source)} alt="" /> : <p>מודדים את המודל</p>}</div>;
}

function download(name: string, text: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function Share({ source, name, config, product, pro, q }: { source: string; name: string; config: PrintConfig; product: boolean; pro: boolean; q: ReturnType<typeof quote> }) {
  const fallback = useRef<HTMLInputElement>(null);
  const [link, setLink] = useState<string | null>(null);
  const copy = async () => {
    const url = `${location.origin}${location.pathname}#/studio/${source}?c=${encodeConfig(config)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast("הקישור הועתק. מי שיפתח אותו יראה בדיוק את זה");
    } catch {
      setLink(url);
      setTimeout(() => fallback.current?.select());
    }
  };
  const doc = () => quoteDocument(name, config, q);
  const text = () => {
    const d = doc();
    return [
      `Modelly: ${name}`, `תאריך: ${d.date}`, "",
      `מידות: ${d.sizeMm.x} x ${d.sizeMm.y} x ${d.sizeMm.z} מ"מ`,
      `טכנולוגיה וחומר: ${d.config.technology}, ${d.config.materialName}`,
      `כמות: ${config.qty}`, `משקל משוער ליחידה: ${d.estimate.grams} גרם`, "",
      ...d.price.lines.map((l) => `${l.label} (${l.detail}): ${money(l.amount)}`),
      `סה"כ כולל מע"מ: ${money(d.price.total)}`, "", d.note,
    ].join("\r\n");
  };
  return (
    <div className="share">
      <h2>לשמור או לשלוח</h2>
      <div className="row">
        {product && <button type="button" className="btn small" onClick={copy}><Icon name="link" size={18} /> העתקת קישור</button>}
        <button type="button" className="btn small" onClick={() => download(`modelly-${source}.txt`, "\ufeff" + text(), "text/plain;charset=utf-8")}><Icon name="download" size={18} /> הצעת מחיר</button>
        {pro && <button type="button" className="btn small" onClick={() => download(`modelly-${source}.json`, JSON.stringify(doc(), null, 2), "application/json")}><Icon name="download" size={18} /> JSON</button>}
      </div>
      {!product && <p className="hint">קובץ שהעליתם נשאר בדפדפן הזה, ולכן אי אפשר לשתף אותו בקישור.</p>}
      {link && <input ref={fallback} className="text-input num" dir="ltr" readOnly value={link} aria-label="קישור לשיתוף" />}
    </div>
  );
}
