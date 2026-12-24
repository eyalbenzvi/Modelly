/** Transparent pricing. All amounts in ILS, VAT included. */
import { MATERIALS, TECHS } from "../data/materials";
import type { GeometryStats, PrintConfig } from "../data/types";
import { estimate, type Estimate } from "./estimate";

export const QTY_TIERS = [
  { from: 50, off: 0.3 },
  { from: 20, off: 0.22 },
  { from: 10, off: 0.16 },
  { from: 5, off: 0.1 },
  { from: 2, off: 0.05 },
] as const;

export const discountFor = (qty: number) => QTY_TIERS.find((t) => qty >= t.from)?.off ?? 0;
export const nextTier = (qty: number) => [...QTY_TIERS].reverse().find((t) => t.from > qty) ?? null;

export interface PriceLine {
  id: "setup" | "material" | "machine" | "finishing" | "discount";
  label: string;
  detail: string;
  amount: number;
}

export interface Quote {
  estimate: Estimate;
  lines: PriceLine[];
  total: number;
  unit: number;
  discount: number;
  /** Working days until it leaves the workshop. */
  days: number;
}

const r1 = (v: number) => Math.round(v * 10) / 10;
const HANDLING = 3.5;
/** Parallel machine hours the workshop gives one order per day. */
const HOURS_PER_DAY = 60;

export function finishingPerUnit(config: PrintConfig, areaCm2: number): number {
  let sum = 0;
  if (config.cleanup) sum += 6 + areaCm2 * 0.012;
  if (config.smooth) sum += 12 + areaCm2 * 0.045;
  if (config.primer) sum += 10 + areaCm2 * 0.035;
  if (config.tolerance === "tight") sum += 8;
  return sum;
}

export function quote(stats: GeometryStats, config: PrintConfig): Quote {
  const e = estimate(stats, config);
  const tech = TECHS[config.tech];
  const material = MATERIALS[config.material];
  const qty = Math.max(1, Math.round(config.qty));

  const setup = r1(tech.setup);
  const materialCost = r1(e.grams * material.perGram * qty);
  const machineUnit = tech.chamber > 0 ? e.chamberCm3 * tech.chamber : e.hours * tech.hourly;
  const machine = r1((machineUnit + HANDLING) * qty);
  const finishing = r1(finishingPerUnit(config, e.areaCm2) * qty);
  const rate = discountFor(qty);
  const discount = r1((materialCost + machine + finishing) * rate);

  const lines: PriceLine[] = [
    { id: "setup", label: "הכנה והקמה", detail: "פעם אחת, לא תלוי בכמות", amount: setup },
    { id: "material", label: "חומר", detail: `${Math.round(e.grams * qty)} גרם`, amount: materialCost },
    {
      id: "machine",
      label: "זמן מכונה וטיפול",
      detail: tech.chamber > 0 ? `${Math.round(e.chamberCm3 * qty)} סמ״ק בתא` : `${formatHours(e.hours * qty)}`,
      amount: machine,
    },
  ];
  if (finishing > 0) lines.push({ id: "finishing", label: "גימור", detail: finishingNames(config), amount: finishing });
  if (discount > 0) lines.push({ id: "discount", label: "הנחת כמות", detail: `${Math.round(rate * 100)}%`, amount: -discount });

  const total = r1(lines.reduce((sum, l) => sum + l.amount, 0));
  const extra = (config.smooth ? 1 : 0) + (config.primer ? 1 : 0);
  return {
    estimate: e,
    lines,
    total,
    unit: total / qty,
    discount: rate,
    days: tech.leadDays + Math.floor((e.hours * qty) / HOURS_PER_DAY) + extra,
  };
}

function finishingNames(c: PrintConfig): string {
  return [c.cleanup && "ניקוי עדין", c.smooth && "החלקה", c.primer && "צבע יסוד", c.tolerance === "tight" && "בקרת מידה"]
    .filter(Boolean)
    .join(", ");
}

export function formatHours(h: number): string {
  const minutes = Math.max(5, Math.round((h * 60) / 5) * 5);
  if (minutes < 60) return `${minutes} דקות`;
  const hh = Math.floor(minutes / 60);
  const mm = minutes % 60;
  return mm ? `${hh}:${String(mm).padStart(2, "0")} שעות` : hh === 1 ? "שעה" : `${hh} שעות`;
}

// ------------------------------------------------------------------- order

export type ShippingId = "pickup" | "locker" | "courier";
export const SHIPPING: Record<ShippingId, { name: string; note: string; price: number; days: number }> = {
  locker: { name: "לוקר או נקודת איסוף", note: "הודעה כשהחבילה מגיעה", price: 19, days: 2 },
  courier: { name: "שליח עד הדלת", note: "תיאום שעה מראש", price: 35, days: 1 },
  pickup: { name: "איסוף מהסטודיו", note: "בלי עלות", price: 0, days: 0 },
};
export const FREE_SHIPPING_FROM = 299;

export const COUPONS: Record<string, { off: number; freeShipping: boolean; note: string }> = {
  MODELLY10: { off: 0.1, freeShipping: false, note: "10% הנחה על ההזמנה" },
  SHIPFREE: { off: 0, freeShipping: true, note: "משלוח חינם" },
};
export const normalizeCoupon = (code: string) => code.trim().toUpperCase();

export function orderTotals(lineTotals: number[], shipping: ShippingId, coupon: string | null) {
  const items = r1(lineTotals.reduce((a, b) => a + b, 0));
  const deal = coupon ? COUPONS[normalizeCoupon(coupon)] : undefined;
  const couponOff = deal ? r1(items * deal.off) : 0;
  const free = items === 0 || deal?.freeShipping || (shipping === "locker" && items - couponOff >= FREE_SHIPPING_FROM);
  const ship = free ? 0 : SHIPPING[shipping].price;
  return { items, couponOff, ship, total: r1(items - couponOff + ship), vat: r1(((items - couponOff + ship) * 18) / 118) };
}

/** Add working days in Israel (Sunday to Thursday). */
export function addWorkdays(from: Date, days: number): Date {
  const d = new Date(from);
  let left = days;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 5 && d.getDay() !== 6) left--;
  }
  return d;
}
