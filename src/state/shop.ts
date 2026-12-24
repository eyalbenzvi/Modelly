import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { GeometryStats, PrintConfig } from "../data/types";
import { COUPONS, normalizeCoupon, orderTotals, quote, SHIPPING, addWorkdays, type ShippingId } from "../engine/pricing";
import { BASE_CONFIG, normalize } from "../engine/simple";

export interface CartItem {
  id: string;
  source: string;
  name: string;
  config: PrintConfig;
  stats: GeometryStats;
}

export interface OrderLine {
  source: string;
  name: string;
  config: PrintConfig;
  total: number;
}

export interface Order {
  id: string;
  tracking: string;
  createdAt: number;
  lines: OrderLine[];
  shipping: ShippingId;
  coupon: string | null;
  totals: ReturnType<typeof orderTotals>;
  customer: { name: string; city: string };
  dueAt: number;
  sample?: boolean;
}

const DAY = 86_400_000;
const seedConfig = (c: Partial<PrintConfig>) => normalize({ ...BASE_CONFIG, ...c });

/** Two sample orders so tracking has something to show on a first visit. */
function seedOrders(now = Date.now()): Order[] {
  const make = (id: string, tracking: string, age: number, due: number, lines: OrderLine[], shipping: ShippingId): Order => ({
    id, tracking, lines, shipping, coupon: null, sample: true,
    createdAt: now - age, dueAt: now + due,
    totals: orderTotals(lines.map((l) => l.total), shipping, null),
    customer: { name: "לקוח לדוגמה", city: "תל אביב" },
  });
  return [
    make("demo-2", "MD-48213-IL", 1.4 * DAY, 2.5 * DAY, [
      { source: "headphones", name: "מעמד אוזניות", config: seedConfig({ color: "chalk", accent: "extruder" }), total: 146.6 },
      { source: "cables", name: "ארגונית כבלים", config: seedConfig({ color: "navy", accent: "sky", qty: 2 }), total: 99.4 },
    ], "locker"),
    make("demo-1", "MD-31907-IL", 12 * DAY, -6 * DAY, [
      { source: "dino", name: "דינו שולחני", config: seedConfig({ material: "pla", color: "pine", accent: "extruder", layer: 0.16 }), total: 43.5 },
    ], "courier"),
  ];
}

interface ShopState {
  cart: CartItem[];
  shipping: ShippingId;
  coupon: string | null;
  orders: Order[];
  add(item: Omit<CartItem, "id">): void;
  update(id: string, patch: Partial<PrintConfig>): void;
  /** Returns an undo function. */
  remove(id: string): () => void;
  setShipping(id: ShippingId): void;
  applyCoupon(code: string): boolean;
  clearCoupon(): void;
  place(customer: { name: string; city: string }): Order;
}

export const lineQuote = (item: Pick<CartItem, "stats" | "config">) => quote(item.stats, item.config);

const sameLine = (a: PrintConfig, b: PrintConfig) =>
  (Object.keys(a) as (keyof PrintConfig)[]).every((k) => k === "qty" || a[k] === b[k]);

export const useShop = create<ShopState>()(
  persist(
    (set, get) => ({
      cart: [],
      shipping: "locker",
      coupon: null,
      orders: seedOrders(),
      add: (item) =>
        set((s) => {
          const twin = s.cart.find((c) => c.source === item.source && sameLine(c.config, item.config));
          if (twin) {
            return { cart: s.cart.map((c) => (c === twin ? { ...c, config: normalize({ ...c.config, qty: c.config.qty + item.config.qty }) } : c)) };
          }
          return { cart: [...s.cart, { ...item, id: Math.random().toString(36).slice(2, 10) }] };
        }),
      update: (id, patch) =>
        set((s) => ({ cart: s.cart.map((c) => (c.id === id ? { ...c, config: normalize({ ...c.config, ...patch }) } : c)) })),
      remove: (id) => {
        const before = get().cart;
        set({ cart: before.filter((c) => c.id !== id) });
        return () => set((s) => {
          const item = before.find((c) => c.id === id);
          if (!item || s.cart.some((c) => c.id === id)) return s;
          const cart = [...s.cart];
          cart.splice(before.indexOf(item), 0, item);
          return { cart };
        });
      },
      setShipping: (shipping) => set({ shipping }),
      applyCoupon: (code) => {
        const key = normalizeCoupon(code);
        if (!(key in COUPONS)) return false;
        set({ coupon: key });
        return true;
      },
      clearCoupon: () => set({ coupon: null }),
      place: (customer) => {
        const { cart, shipping, coupon } = get();
        const quotes = cart.map(lineQuote);
        const now = new Date();
        const days = Math.max(...quotes.map((q) => q.days)) + SHIPPING[shipping].days;
        const n = Math.floor(10000 + Math.random() * 89999);
        const order: Order = {
          id: now.getTime().toString(36),
          tracking: `MD-${n}-IL`,
          createdAt: now.getTime(),
          lines: cart.map((c, i) => ({ source: c.source, name: c.name, config: c.config, total: quotes[i].total })),
          shipping,
          coupon,
          totals: orderTotals(quotes.map((q) => q.total), shipping, coupon),
          customer,
          dueAt: addWorkdays(now, days).getTime(),
        };
        set((s) => ({ orders: [order, ...s.orders], cart: [], coupon: null }));
        return order;
      },
    }),
    { name: "modelly-shop", version: 1 },
  ),
);

export const STAGES = [
  { id: "received", name: "התקבלה", note: "ההזמנה נקלטה בסטודיו" },
  { id: "review", name: "בדיקת קובץ", note: "עובי דופן, תמיכות וכיוון" },
  { id: "printing", name: "בהדפסה", note: "שכבה אחרי שכבה" },
  { id: "finishing", name: "גימור ואריזה", note: "ניקוי ובקרה" },
  { id: "shipped", name: "בדרך אליכם", note: "נמסרה לשילוח" },
  { id: "delivered", name: "הגיעה", note: "תהנו" },
] as const;

/** Simulated: progress follows the promised date, so it moves by itself. */
export function stageOf(order: Order, now = Date.now()): { index: number; within: number } {
  const t = Math.min(1, Math.max(0, (now - order.createdAt) / (order.dueAt - order.createdAt)));
  const marks = [0, 0.04, 0.16, 0.6, 0.76, 1];
  let index = 0;
  for (let i = 0; i < marks.length; i++) if (t >= marks[i]) index = i;
  const end = marks[index + 1] ?? 1;
  return { index, within: end > marks[index] ? (t - marks[index]) / (end - marks[index]) : 1 };
}
