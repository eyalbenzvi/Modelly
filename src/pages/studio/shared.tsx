import { productById } from "../../data/products";
import type { GeometryStats, PrintConfig } from "../../data/types";
import type { Finding } from "../../engine/diagnostics";
import { discountFor, finishingPerUnit, QTY_TIERS, type Quote } from "../../engine/pricing";
import { useStudio } from "../../state/studio";
import { Num, Stepper, Swatches } from "../../ui/bits";

export interface PanelProps {
  source: string;
  stats: GeometryStats;
  config: PrintConfig;
  q: Quote;
  findings: Finding[];
  setScale: (s: number) => void;
  maxScale: number;
}

/** What switching one finishing option on adds per unit, before discount. */
export function finishingDelta(config: PrintConfig, area: number, key: "cleanup" | "smooth" | "primer") {
  const on = finishingPerUnit({ ...config, [key]: true }, area);
  const off = finishingPerUnit({ ...config, [key]: false }, area);
  return on - off;
}

export function ColorPicker({ source, config, plain }: { source: string; config: PrintConfig; plain?: boolean }) {
  const patch = useStudio((s) => s.patch);
  const product = productById(source);
  const canAccent = config.tech === "fdm";
  const part = product?.accentLabel ?? "החלק התחתון";
  return (
    <>
      <Swatches material={config.material} value={config.color} onChange={(color) => patch(source, { color })} label="צבע ראשי" plain={plain} />
      <div className="second-color">
        <label className="switch">
          <input
            type="checkbox" checked={!!config.accent} disabled={!canAccent}
            onChange={(e) => patch(source, { accent: e.target.checked ? (config.color === "chalk" ? "extruder" : "chalk") : null })}
          />
          <span className="switch-track" />
          <span><b>צבע שני</b> <small>{canAccent ? part : plain ? "לא אפשרי בסוג ההדפסה הזה" : "רק ב-FDM"}</small></span>
        </label>
        {config.accent && <Swatches material={config.material} value={config.accent} onChange={(accent) => patch(source, { accent })} label={`צבע שני: ${part}`} plain={plain} />}
      </div>
    </>
  );
}

export function Quantity({ source, config }: { source: string; config: PrintConfig }) {
  const patch = useStudio((s) => s.patch);
  const rate = discountFor(config.qty);
  return (
    <div className="qty">
      <Stepper label="כמות" value={config.qty} onChange={(qty) => patch(source, { qty })} />
      <div className="tiers" role="group" aria-label="הנחת כמות">
        {[...QTY_TIERS].reverse().slice(1, 4).map((t) => (
          <button type="button" key={t.from} aria-pressed={rate === t.off} onClick={() => patch(source, { qty: t.from })}>
            מ-<Num>{t.from}</Num> <span className="off"><Num>{Math.round(t.off * 100)}%</Num> הנחה</span>
          </button>
        ))}
      </div>
    </div>
  );
}
