import { MATERIALS } from "../../data/materials";
import { productById } from "../../data/products";
import type { PurposeId } from "../../data/types";
import { quote } from "../../engine/pricing";
import { applyPurpose, closestPurpose, PURPOSES, purposeOf } from "../../engine/simple";
import { useStudio } from "../../state/studio";
import { Check, Icon, money, Num, Segments, Slider } from "../../ui/bits";
import { Beads } from "../../ui/Logo";
import { ColorPicker, finishingDelta, Quantity, type PanelProps } from "./shared";

const PICTURE: Record<PurposeId, React.ReactNode> = {
  decor: <Beads rows={[[[16, 28]], [[18, 26]], [[13, 31]], [[10, 34]], [[12, 32]], [[17, 27]]]} />,
  everyday: <Beads rows={[[[8, 30]], [[8, 30], [37, 38]], [[8, 30], [39, 39]], [[8, 30], [37, 38]], [[8, 30]]]} />,
  strong: <Beads width={7} gap={8} rows={[[[7, 37]], [[7, 37]], [[7, 13], [31, 37]], [[7, 13], [31, 37]]]} />,
  detail: <Beads width={2} gap={3} rows={[[[22, 22]], [[20, 24]], [[19, 25]], [[20, 24]], [[17, 27]], [[14, 30]], [[13, 31]], [[15, 29]], [[17, 27]], [[16, 28]], [[14, 30]], [[11, 33]]]} />,
};

/** Everyday comparison for the longest side, in mm. */
function likeA(mm: number): string {
  const steps: [number, string][] = [[30, "כמו מטבע גדול"], [50, "כמו כדור פינג־פונג"], [75, "כמו ביצה"], [105, "כמו ספל קפה"], [150, "כמו טלפון"], [200, "כמו ספר כיס"], [260, "כמו בקבוק מים"], [320, "כמו דף A4"]];
  return steps.find(([max]) => mm <= max)?.[1] ?? "גדול יותר מדף A4";
}

export function SimplePanel({ source, stats, config, q, findings, setScale, maxScale }: PanelProps) {
  const { purpose, patch, setMode } = useStudio();
  const wanted = useStudio((s) => s.wanted[source]);
  const product = productById(source);
  const active = purposeOf(config, stats);
  const reading = PURPOSES.find((p) => p.id === (active ?? closestPurpose(config)))!;
  const d = q.estimate.dims;
  const sizes = product?.sizes ?? { s: 0.6, m: 1, l: 1.5 };
  const size = (["s", "m", "l"] as const).find((k) => Math.abs(Math.min(sizes[k], maxScale) - config.scale) < 0.004) ?? null;
  const notes = findings.filter((f) => f.plain && f.level !== "stop");
  const material = MATERIALS[config.material];
  const minS = Math.min(0.3, sizes.s);
  const maxS = Math.max(sizes.l, Math.min(maxScale, sizes.l * 1.35));

  return (
    <div className="controls">
      <section>
        <h2>למה זה מיועד?</h2>
        <div className="purposes" role="radiogroup" aria-label="למה זה מיועד">
          {PURPOSES.map((p) => {
            const price = quote(stats, applyPurpose(config, p.id, stats, wanted)).total;
            return (
              <label key={p.id} className="purpose">
                <input type="radio" name="purpose" checked={active === p.id} onChange={() => purpose(source, p.id, stats)} />
                <span className="purpose-card">
                  {PICTURE[p.id]}
                  <b>{p.name}</b>
                  <small>{p.tagline}</small>
                  <Num>{money(price)}</Num>
                </span>
              </label>
            );
          })}
        </div>
        {!active && (
          <div className="notice">
            <p>יש כאן התאמה אישית מהמצב המקצועי, הכי קרובה ל״{reading.name}״. היא נשמרת עד שתבחרו כרטיס.</p>
            <button type="button" className="btn small" onClick={() => setMode("pro")}>לפרטים</button>
          </div>
        )}
      </section>

      <section>
        <h2>גודל</h2>
        <Segments
          label="גודל מוכן" value={size ?? ("" as "s")}
          onChange={(k) => setScale(Math.min(sizes[k], maxScale))}
          options={(["s", "m", "l"] as const).map((k) => ({
            id: k, name: <Num>{k.toUpperCase()}</Num>,
            note: <><Num>{((stats.dims.z * Math.min(sizes[k], maxScale)) / 10).toFixed(1)}</Num> ס״מ</>,
          }))}
        />
        <div className="size-line">
          <span>גובה</span>
          <Num className="size-value">{(d.z / 10).toFixed(1)}</Num><span>ס״מ{d.z >= Math.max(d.x, d.y) ? "" : `, ובצד הארוך ${(Math.max(d.x, d.y) / 10).toFixed(1)}`}, {likeA(Math.max(d.x, d.y, d.z))}</span>
        </div>
        <Slider ticks label="גובה בסנטימטרים" value={config.scale} min={minS} max={maxS} step={0.005} format={(v) => `${((stats.dims.z * v) / 10).toFixed(1)} ס״מ`} onChange={setScale} />
        {product?.fixedFit && Math.abs(config.scale - 1) > 0.004 && <p className="hint warn"><Icon name="warn" size={17} /> {product.fixedFit}.</p>}
      </section>

      <section>
        <h2>צבע</h2>
        <ColorPicker source={source} config={config} plain />
      </section>

      <section>
        <h2>תוספות</h2>
        <Check title="החלקת פני השטח" note={material.smoothing ? "קווי ההדפסה כמעט נעלמים" : "בבחירה הזו המשטח כבר חלק"} checked={config.smooth} disabled={!material.smoothing} price={finishingDelta(config, q.estimate.areaCm2, "smooth")} onChange={(smooth) => patch(source, { smooth })} />
        <Check title="מוכן לצביעה" note="שכבת בסיס אפורה, לצבוע בבית" checked={config.primer} disabled={material.flexible} price={finishingDelta(config, q.estimate.areaCm2, "primer")} onChange={(primer) => patch(source, { primer })} />
      </section>

      <section>
        <h2>כמות</h2>
        <Quantity source={source} config={config} />
      </section>

      <section className="get">
        <h2>מה תקבלו</h2>
        <p className="get-lead">{material.plain}, במשקל של כ-<Num>{Math.round(q.estimate.grams)}</Num> גרם.</p>
        <ul>
          {reading.get.map((g) => <li key={g}><Icon name="check" size={18} /> {g}</li>)}
          {reading.mind && <li className="warn"><Icon name="warn" size={18} /> {reading.mind}</li>}
          {notes.map((n) => <li key={n.id} className={n.level}><Icon name={n.level === "warn" ? "warn" : "check"} size={18} /> {n.plain}</li>)}
        </ul>
      </section>
    </div>
  );
}
