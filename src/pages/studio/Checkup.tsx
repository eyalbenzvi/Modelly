/** The result of checking a model: what is wrong, why it matters, what to do. */
import { useState } from "react";
import type { PrintConfig } from "../../data/types";
import type { Finding, Fix, Mark } from "../../engine/diagnostics";
import type { LoadedModel } from "../../engine/geometry";
import { convertUnits, restoreModel } from "../../engine/models";
import { quote } from "../../engine/pricing";
import { useStudio } from "../../state/studio";
import { Icon, money, Num, toast } from "../../ui/bits";

interface Props {
  source: string;
  name: string;
  model: LoadedModel;
  config: PrintConfig;
  findings: Finding[];
  total: number;
  product: boolean;
  mark: Mark | null;
  onMark: (mark: Mark | null) => void;
  /** The mesh itself was replaced. */
  onModel: () => void;
}

export function Checkup({ source, name, model, config, findings, total, product, mark, onMark, onModel }: Props) {
  const { apply, accept } = useStudio();
  const accepted = useStudio((s) => s.accepted[source]) ?? [];
  const [busy, setBusy] = useState(false);
  const open = findings.filter((f) => f.level !== "ok");
  const fine = findings.filter((f) => f.level === "ok");
  if (product && open.length === 0) return null;
  const stops = open.filter((f) => f.level === "stop").length;

  const run = async (fix: Fix) => {
    onMark(null);
    if (fix.factor) {
      setBusy(true);
      try {
        await convertUnits(source, name, fix.factor);
        onModel();
        toast("המידות הומרו ובדקנו את המודל שוב", {
          label: "ביטול",
          run: () => void restoreModel(source, name, model).then(onModel),
        });
      } catch (e) {
        toast((e as Error).message);
      } finally {
        setBusy(false);
      }
    } else if (fix.config) {
      apply(source, fix.config);
      toast("בוצע, המחיר עודכן", { label: "ביטול", run: () => apply(source, config) });
    }
  };
  const show = (m: Mark) => {
    onMark(mark === m ? null : m);
    if (mark !== m) document.querySelector(".stage")?.scrollIntoView({ block: "nearest" });
  };

  return (
    <section className={`checkup ${stops ? "stop" : open.length ? "warn" : "ok"}`} id="checkup" aria-label="בדיקת המודל">
      <div className="checkup-head">
        <Icon name={stops ? "stop" : open.length ? "warn" : "check"} size={24} />
        <div>
          <h2>{stops ? "לפני שמזמינים צריך להחליט" : open.length ? "אפשר להדפיס, וכדאי להחליט" : "המודל מוכן להדפסה"}</h2>
          <p>
            {open.length === 0 ? "בדקנו את הקובץ ואין מה לתקן." : open.length === 1 ? "מצאנו דבר אחד. בחרו מה מתאים לכם:" : <>מצאנו <Num>{open.length}</Num> דברים. בכל אחד בחרו מה מתאים לכם:</>}
          </p>
        </div>
      </div>

      {open.map((f) => (
        <article key={f.id} className={`issue ${f.level}`}>
          <div className="issue-head">
            <h3>{f.title}</h3>
            {f.mark && (f.mark === "overhang" || model.marks) && (
              <button type="button" className="chip-btn" aria-pressed={mark === f.mark} onClick={() => show(f.mark!)}>{mark === f.mark ? "להסתיר סימון" : "להראות לי איפה"}</button>
            )}
          </div>
          <p>{f.what} {f.why}</p>
          {(f.fixes.length > 0 || f.keep) && (
            <div className="fixes" role="group" aria-label={`מה לעשות: ${f.title}`}>
              {f.fixes.map((fix, i) => {
                const price = fix.config ? quote(model.stats, fix.config).total : null;
                return (
                  <button key={fix.id} type="button" className={`fix ${i === 0 ? "best" : ""}`} disabled={busy} onClick={() => void run(fix)}>
                    <span><b>{fix.label}</b>{i === 0 && <em>מומלץ</em>}<small>{fix.note}</small></span>
                    {price !== null && <Num>{Math.abs(price - total) < 0.05 ? "אותו מחיר" : money(price)}</Num>}
                  </button>
                );
              })}
              {f.keep && (
                <button type="button" className="fix keep" disabled={busy} onClick={() => { onMark(null); accept(source, f.id, true); }}>
                  <span><b>{f.keep}</b></span>
                  {f.id !== "units" && <Num>{money(total)}</Num>}
                </button>
              )}
            </div>
          )}
          {f.fixes.length === 0 && !f.keep && <p className="issue-none">אין שיטה אצלנו שפותרת את זה בגודל הנוכחי. צריך לשנות את הקובץ:</p>}
          {f.diy && (
            <details open={f.fixes.length === 0 && !f.keep}>
              <summary>לתקן את הקובץ בעצמי</summary>
              <ol>{f.diy.map((s) => <li key={s}>{s}</li>)}</ol>
            </details>
          )}
        </article>
      ))}

      {!product && fine.length > 0 && (
        <details className="checked">
          <summary>מה בדקנו ותקין</summary>
          <ul>
            {fine.map((f) => (
              <li key={f.id}>
                <Icon name="check" size={18} />
                <div>
                  <b>{f.title}</b>
                  <p>{f.what} {f.why}</p>
                  {accepted.includes(f.id) && f.keep && <button type="button" className="text-link" onClick={() => accept(source, f.id, false)}>בחרתם להשאיר כך. לשנות</button>}
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
