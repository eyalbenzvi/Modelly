import { useEffect, useId, useState, type ReactNode } from "react";
import { create } from "zustand";
import { FINISHES, MATERIALS, swatch, swatchesFor } from "../data/materials";
import type { MaterialId } from "../data/types";

/** Numbers are always left to right, monospaced and aligned. */
export function Num({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`num ${className}`} dir="ltr">{children}</span>;
}

export const money = (v: number) => `${v < 0 ? "-" : ""}₪${Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const Money = ({ value, className }: { value: number; className?: string }) => <Num className={className}>{money(value)}</Num>;

const dateFormat = new Intl.DateTimeFormat("he-IL", { weekday: "long", day: "numeric", month: "numeric" });
export const formatDate = (d: Date | number) => dateFormat.format(d);

export function Icon({ name, size = 20 }: { name: keyof typeof ICONS; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {ICONS[name]}
    </svg>
  );
}
const ICONS = {
  bag: <><path d="M5 8h14l1 12H4z" /><path d="M8.500 10.500V7a3.500 3.500 0 0 1 7 0v3.500" /></>,
  upload: <><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v4h16v-4" /></>,
  minus: <path d="M5 12h14" />,
  plus: <path d="M5 12h14M12 5v14" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  trash: <><path d="M4 7h16M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /></>,
  check: <path d="M5 13l4.500 4.500L19 7" />,
  warn: <><path d="M12 3.500l9.500 17h-19z" /><path d="M12 10v4.500M12 17.500v.01" /></>,
  stop: <><circle cx="12" cy="12" r="9" /><path d="M12 7.500v5.500M12 16.500v.01" /></>,
  link: <><path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1" /><path d="M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1-1" /></>,
  download: <><path d="M12 4v12M7 11l5 5 5-5" /><path d="M4 20h16" /></>,
  play: <path d="M8 5l11 7-11 7z" />,
  pause: <path d="M8 5v14M16 5v14" />,
  arrow: <path d="M19 12H5M11 6l-6 6 6 6" />,
  chevron: <path d="M6 9l6 6 6-6" />,
  truck: <><path d="M3 6h11v11H3zM14 10h4l3 3.500V17h-7" /><circle cx="7.500" cy="18" r="1.800" /><circle cx="17.500" cy="18" r="1.800" /></>,
} as const;

export function Stepper({ value, min = 1, max = 200, onChange, label }: { value: number; min?: number; max?: number; onChange: (v: number) => void; label: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null) {
      const n = Math.round(Number(draft));
      if (draft.trim() && Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)));
      setDraft(null);
    }
  };
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="להוסיף אחד"><Icon name="plus" size={18} /></button>
      <input
        className="num" dir="ltr" inputMode="numeric" aria-label={label}
        value={draft ?? value}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
      />
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label="להוריד אחד"><Icon name="minus" size={18} /></button>
    </div>
  );
}

/** Radio group styled as adjoining segments. */
export function Segments<T extends string | number>({ value, options, onChange, label, className = "" }: {
  value: T;
  options: { id: T; name: ReactNode; note?: ReactNode }[];
  onChange: (id: T) => void;
  label: string;
  className?: string;
}) {
  const name = useId();
  return (
    <div className={`segments ${className}`} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <label key={o.id} className="segment">
          <input type="radio" name={name} checked={value === o.id} onChange={() => onChange(o.id)} />
          <span>{o.name}{o.note && <small>{o.note}</small>}</span>
        </label>
      ))}
    </div>
  );
}

export function Spool({ id, size }: { id: string; size?: number }) {
  const s = swatch(id);
  return <span className={`spool ${s.finish}`} style={{ "--c": s.hex, ...(size ? { width: size, height: size } : {}) } as React.CSSProperties} />;
}

export function Swatches({ material, value, onChange, label, plain }: { material: MaterialId; value: string; onChange: (id: string) => void; label: string; plain?: boolean }) {
  const name = useId();
  const active = swatch(value);
  return (
    <div className="swatches">
      <div className="swatch-row" role="radiogroup" aria-label={label}>
        {swatchesFor(material).map((s) => (
          <label key={s.id} title={`${s.name}, ${FINISHES[s.finish].name}`}>
            <input type="radio" name={name} checked={s.id === value} onChange={() => onChange(s.id)} aria-label={`${s.name}, ${FINISHES[s.finish].name}`} />
            <Spool id={s.id} />
          </label>
        ))}
      </div>
      <p className="swatch-note">
        <b>{active.name}</b> {plain ? FINISHES[active.finish].note : <><bdi>{FINISHES[active.finish].name}</bdi>, {FINISHES[active.finish].note}. זמין ב-<bdi>{MATERIALS[material].name}</bdi></>}
      </p>
    </div>
  );
}

export function Slider({ value, min, max, step, onChange, label, format, ticks }: {
  value: number; min: number; max: number; step: number; onChange: (v: number) => void; label: string; format?: (v: number) => string; ticks?: boolean;
}) {
  const pct = ((Math.min(max, Math.max(min, value)) - min) / (max - min)) * 100;
  return (
    <input
      type="range" className={`slider ${ticks ? "ticks" : ""}`} dir="rtl"
      min={min} max={max} step={step} value={value}
      aria-label={label} aria-valuetext={format?.(value)}
      style={{ "--pct": `${pct}%` } as React.CSSProperties}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  );
}

export function Check({ checked, onChange, title, note, price, disabled }: { checked: boolean; onChange: (v: boolean) => void; title: string; note: string; price?: number; disabled?: boolean }) {
  return (
    <label className={`check ${disabled ? "off" : ""}`}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="tick"><Icon name="check" size={15} /></span>
      <span className="check-text"><b>{title}</b><small>{note}</small></span>
      {price !== undefined && !disabled && <Num className="check-price">+{money(price)}</Num>}
    </label>
  );
}

// ------------------------------------------------------------------ toasts

interface Toast { id: number; text: string; action?: { label: string; run: () => void } }
export const useToasts = create<{ list: Toast[]; push(text: string, action?: Toast["action"]): void; drop(id: number): void }>((set) => ({
  list: [],
  push: (text, action) => {
    const id = Date.now() + Math.random();
    set((s) => ({ list: [...s.list.filter((t) => t.text !== text).slice(-1), { id, text, action }] }));
    // A message with a button needs time to be read and reached, also on a slow phone.
    setTimeout(() => set((s) => ({ list: s.list.filter((t) => t.id !== id) })), action ? 14_000 : 5200);
  },
  drop: (id) => set((s) => ({ list: s.list.filter((t) => t.id !== id) })),
}));
export const toast = (text: string, action?: Toast["action"]) => useToasts.getState().push(text, action);

export function Toasts() {
  const { list, drop } = useToasts();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className="toast">
          <span>{t.text}</span>
          {t.action && <button type="button" onClick={() => { t.action!.run(); drop(t.id); }}>{t.action.label}</button>}
        </div>
      ))}
    </div>
  );
}

export function useTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | Modelly`;
  }, [title]);
}

export function useReducedMotion() {
  const [reduced, set] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => set(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return reduced;
}
