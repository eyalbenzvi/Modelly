import { materialsFor, MATERIALS, TECHS } from "../../data/materials";
import { productById } from "../../data/products";
import type { InfillPattern, OrientationId, SupportId, TechId, ToleranceId } from "../../data/types";
import { formatHours, quote } from "../../engine/pricing";
import { switchTech } from "../../engine/simple";
import { useStudio } from "../../state/studio";
import { Check, Icon, money, Num, Segments, Slider, Stepper } from "../../ui/bits";
import { ColorPicker, finishingDelta, Quantity, type PanelProps } from "./shared";

const RATINGS: { key: "strength" | "surface" | "detail" | "value"; name: string }[] = [
  { key: "strength", name: "חוזק" },
  { key: "surface", name: "גימור" },
  { key: "detail", name: "פירוט" },
  { key: "value", name: "חיסכון" },
];

const PATTERNS: Record<InfillPattern, { name: string; path: string }> = {
  gyroid: { name: "Gyroid", path: "M0 6q5-7 10 0t10 0 10 0 10 0M0 15q5 7 10 0t10 0 10 0 10 0M0 24q5-7 10 0t10 0 10 0 10 0" },
  grid: { name: "Grid", path: "M-2 12L12-2M-2 32L32-2M8 32L42-2M28 32L42 18M-2 18L12 32M-2-2L32 32M8-2L42 32M28-2L42 12" },
  honeycomb: { name: "Honeycomb", path: "M0 5l6-4 6 4v7l-6 4-6-4zM12 5l6-4 6 4v7l-6 4-6-4M24 5l6-4 6 4v7l-6 4-6-4M6 16v7l6 4 6-4v-7M18 23l6 4 6-4v-7M0 27l6-4M30 23l6 4 4-3" },
};

const ORIENT: { id: OrientationId; name: string; note: string }[] = [
  { id: "auto", name: "אוטומטי", note: "הציון הגבוה ביותר" },
  { id: "strength", name: "חוזק", note: "נמוך ושטוח" },
  { id: "beauty", name: "אסתטיקה", note: "מעט סימני תמיכה" },
  { id: "asis", name: "כמו בקובץ", note: "בלי סיבוב" },
];

export function ProPanel({ source, stats, config, q, findings, setScale, maxScale }: PanelProps) {
  const { patch, tech: setTech, material: setMaterial } = useStudio();
  const wanted = useStudio((s) => s.wanted[source]);
  const product = productById(source);
  const tech = TECHS[config.tech];
  const material = MATERIALS[config.material];
  const e = q.estimate;
  const pose = stats.orientations[config.orientation];
  const turned = pose.rotation.xDeg || pose.rotation.yDeg;

  return (
    <div className="controls pro">
      <dl className="readout">
        <div><dt>מידות על המשטח, X × Y × Z</dt><dd><Num>{e.plate.x.toFixed(1)} × {e.plate.y.toFixed(1)} × {e.plate.z.toFixed(1)}</Num> <small>mm</small></dd></div>
        <div><dt>נפח</dt><dd><Num>{e.volumeCm3.toFixed(1)}</Num> <small>cm³</small></dd></div>
        <div><dt>שטח פנים</dt><dd><Num>{e.areaCm2.toFixed(0)}</Num> <small>cm²</small></dd></div>
        <div><dt>משקל</dt><dd><Num>{e.grams.toFixed(1)}</Num> <small>g</small></dd></div>
        <div><dt>{tech.chamber ? "חלק יחסי במכונה" : "זמן מכונה"}</dt><dd><Num>{formatHours(e.hours).replace(/ .*/, "")}</Num> <small>{formatHours(e.hours).replace(/^[\d:]+ ?/, "") || "שעה"}</small></dd></div>
        <div><dt>שכבות</dt><dd><Num>{e.layers.toLocaleString("en-US")}</Num></dd></div>
      </dl>

      <section>
        <h2>טכנולוגיה</h2>
        <div className="techs" role="radiogroup" aria-label="טכנולוגיית הדפסה">
          {(Object.keys(TECHS) as TechId[]).map((id) => {
            const t = TECHS[id];
            const option = quote(stats, id === config.tech ? config : switchTech(config, id, wanted));
            return (
              <label key={id} className="tech">
                <input type="radio" name="tech" checked={config.tech === id} onChange={() => setTech(source, id)} />
                <span className="tech-card">
                  <span className="tech-name"><b dir="ltr">{t.name}</b><Num>{option.estimate.fits ? money(option.total) : "גדול מדי"}</Num></span>
                  <span className="bars">
                    {RATINGS.map((r) => (
                      <span key={r.key} className="bar"><small>{r.name}</small><i role="img" aria-label={`${t[r.key]} מתוך 5`}>{[1, 2, 3, 4, 5].map((n) => <u key={n} className={n <= t[r.key] ? "on" : ""} />)}</i></span>
                    ))}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
        <p className="hint"><b>{tech.nameHe}.</b> {tech.best}. {tech.watch}.</p>
      </section>

      <section>
        <h2>חומר</h2>
        <div className="materials" role="radiogroup" aria-label="חומר">
          {materialsFor(config.tech).map((m) => (
            <label key={m.id} className="material">
              <input type="radio" name="material" checked={config.material === m.id} onChange={() => setMaterial(source, m.id)} />
              <span><b dir="ltr">{m.name}</b><small>{m.note}</small></span>
            </label>
          ))}
        </div>
        <dl className="facts">
          <div><dt>חוזק מתיחה</dt><dd><Num>{material.strengthMpa} MPa</Num></dd></div>
          <div><dt>עמידות בחום</dt><dd><Num>{material.tempC}°C</Num></dd></div>
          <div><dt>צפיפות</dt><dd><Num>{material.density} g/cm³</Num></dd></div>
          <div><dt>דופן מינימלית</dt><dd><Num>{material.minWall} mm</Num></dd></div>
        </dl>
      </section>

      <section>
        <h2>צבע וגימור</h2>
        <ColorPicker source={source} config={config} />
      </section>

      <section>
        <h2>פרמטרי הדפסה</h2>
        <div className="field">
          <span className="field-name">Layer Height <small>mm</small></span>
          <Segments label="גובה שכבה" value={config.layer} onChange={(layer) => patch(source, { layer })} options={tech.layers.map((l) => ({ id: l, name: <Num>{l}</Num> }))} />
        </div>
        {tech.parametric ? (
          <>
            <div className="field">
              <span className="field-name">Infill <Num className="field-value">{config.infill}%</Num></span>
              <Slider ticks label="אחוז מילוי" value={config.infill} min={0} max={100} step={5} format={(v) => `${v}%`} onChange={(infill) => patch(source, { infill })} />
            </div>
            <div className="field">
              <span className="field-name">Infill Pattern</span>
              <div className="patterns" role="radiogroup" aria-label="דפוס מילוי">
                {(Object.keys(PATTERNS) as InfillPattern[]).map((id) => (
                  <label key={id}>
                    <input type="radio" name="pattern" checked={config.pattern === id} onChange={() => patch(source, { pattern: id })} />
                    <span><svg viewBox="0 0 40 30" aria-hidden><path d={PATTERNS[id].path} /></svg><b dir="ltr">{PATTERNS[id].name}</b></span>
                  </label>
                ))}
              </div>
            </div>
            <div className="field inline">
              <span className="field-name">Wall Count <small><Num>{(config.walls * 0.45).toFixed(2)} mm</Num></small></span>
              <Stepper label="מספר דפנות" min={1} max={8} value={config.walls} onChange={(walls) => patch(source, { walls })} />
            </div>
          </>
        ) : (
          <p className="hint">ב-{tech.name} החלק מוצק. גופים עבים מרוקנים לדופן של <Num>{config.tech === "sla" ? "2.4" : "3.0"} mm</Num> כדי לחסוך בחומר.</p>
        )}
      </section>

      <section>
        <h2>כיוון, תמיכות וסובלנות</h2>
        <div className="field">
          <span className="field-name">Orientation</span>
          <Segments className="grid2" label="כיוון הדפסה" value={config.orientation} onChange={(orientation) => patch(source, { orientation })} options={ORIENT} />
          <p className="hint">{turned ? <>סיבוב <Num>X {pose.rotation.xDeg}° Y {pose.rotation.yDeg}°</Num>, </> : "בלי סיבוב, "}ציון תנוחה <Num>{Math.round(pose.score)}/100</Num>, גובה <Num>{e.plate.z.toFixed(1)} mm</Num></p>
        </div>
        {tech.supports ? (
          <div className="field">
            <span className="field-name">Supports <small><Num>{e.supportCm3.toFixed(1)} cm³</Num></small></span>
            <Segments<SupportId> label="תמיכות" value={config.supports} onChange={(supports) => patch(source, { supports })} options={[{ id: "auto", name: "Auto" }, { id: "tree", name: "Tree" }, { id: "minimal", name: "Minimal" }]} />
          </div>
        ) : <p className="hint">ב-{tech.name} אין תמיכות: האבקה מחזיקה את החלק.</p>}
        <div className="field">
          <span className="field-name">Tolerance <small>מרווח לחלקים משתלבים</small></span>
          <Segments<ToleranceId>
            label="סובלנות" value={config.tolerance} onChange={(tolerance) => patch(source, { tolerance })}
            options={[
              { id: "loose", name: "Loose", note: <Num>+0.40 mm</Num> },
              { id: "standard", name: "Standard", note: <Num>+0.20 mm</Num> },
              { id: "tight", name: "Tight", note: <Num>+0.10 mm</Num> },
            ]}
          />
        </div>
      </section>

      <section>
        <h2>קנה מידה</h2>
        <div className="field">
          <span className="field-name">Scale <Num className="field-value">{(config.scale * 100).toFixed(1)}%</Num></span>
          <Slider ticks label="קנה מידה" value={config.scale} min={0.1} max={Math.max(1.2, Math.min(maxScale, 4))} step={0.005} format={(v) => `${Math.round(v * 100)}%`} onChange={setScale} />
          <button type="button" className="text-link" disabled={config.scale === 1} onClick={() => setScale(1)}>חזרה ל-<Num>100%</Num></button>
          {product?.fixedFit && Math.abs(config.scale - 1) > 0.004 && <p className="hint warn"><Icon name="warn" size={17} /> {product.fixedFit}.</p>}
        </div>
      </section>

      <section>
        <h2>Post-Processing</h2>
        <Check title="ניקוי תמיכות עדין" note="ליטוש ידני של נקודות המגע. הסרה בסיסית תמיד כלולה" checked={config.cleanup} price={finishingDelta(config, e.areaCm2, "cleanup")} onChange={(cleanup) => patch(source, { cleanup })} />
        <Check title={config.material === "asa" || !tech.supports ? "החלקת אדים" : "שיוף והחלקה"} note={material.smoothing ? "מוריד את קווי השכבות" : `לא מתאים ל-${material.name}`} disabled={!material.smoothing} checked={config.smooth} price={finishingDelta(config, e.areaCm2, "smooth")} onChange={(smooth) => patch(source, { smooth })} />
        <Check title="צבע יסוד" note={material.flexible ? "לא נצמד לחומר גמיש" : "פריימר אפור לצביעה"} disabled={material.flexible} checked={config.primer} price={finishingDelta(config, e.areaCm2, "primer")} onChange={(primer) => patch(source, { primer })} />
      </section>

      <section>
        <h2>כמות</h2>
        <Quantity source={source} config={config} />
      </section>

      <section>
        <h2>אבחון גיאומטרי</h2>
        <ul className="findings">
          {findings.map((f) => (
            <li key={f.id} className={f.level}>
              <Icon name={f.level === "ok" ? "check" : f.level === "warn" ? "warn" : "stop"} />
              <div><b>{f.tech.title}</b><p>{f.tech.detail}</p></div>
            </li>
          ))}
          {stats.warnings.map((w) => <li key={w} className="ok"><Icon name="check" /><div><p>{w}</p></div></li>)}
        </ul>
        <p className="hint"><Num>{stats.triangles.toLocaleString("en-US")}</Num> משולשים. הניתוח הוא הערכה גיאומטרית ולא תוצאה של סלייסר.</p>
      </section>
    </div>
  );
}
