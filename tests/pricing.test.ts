import { beforeAll, describe, expect, it } from "vitest";
import type { GeometryStats, PrintConfig } from "../src/data/types";
import { canOrder, diagnose } from "../src/engine/diagnostics";
import { analyzeModel } from "../src/engine/geometry";
import { addWorkdays, discountFor, nextTier, orderTotals, quote } from "../src/engine/pricing";
import { applyPurpose, BASE_CONFIG, PURPOSES, switchTech } from "../src/engine/simple";
import { box, product } from "./helpers";

let stats: GeometryStats;
beforeAll(async () => { stats = (await product("phone")).stats; });
const price = (patch: Partial<PrintConfig>) => quote(stats, { ...BASE_CONFIG, ...patch });

describe("quote", () => {
  it("adds up to exactly the lines it shows", () => {
    for (const { id } of PURPOSES) for (const qty of [1, 3, 25]) {
      const q = quote(stats, { ...applyPurpose(BASE_CONFIG, id, stats), qty, smooth: true });
      expect(q.lines.reduce((s, l) => s + l.amount, 0)).toBeCloseTo(q.total, 6);
      expect(q.unit * qty).toBeCloseTo(q.total, 6);
    }
  });
  it("moves with every parameter that costs something", () => {
    const base = price({}).total;
    expect(price({ infill: 60 }).total).toBeGreaterThan(base);
    expect(price({ walls: 6 }).total).toBeGreaterThan(base);
    expect(price({ layer: 0.12 }).total).toBeGreaterThan(base);
    expect(price({ pattern: "honeycomb" }).total).toBeGreaterThan(base);
    expect(price({ scale: 1.3 }).total).toBeGreaterThan(base);
    expect(price({ accent: "chalk" }).total).toBeGreaterThan(base);
    expect(price({ smooth: true }).total).toBeGreaterThan(base);
    expect(price({ primer: true }).total).toBeGreaterThan(base);
    expect(price({ tolerance: "tight" }).total).toBeGreaterThan(base);
    expect(price({ supports: "minimal" }).total).toBeLessThan(base);
  });
  it("never uses more plastic than a solid part", () => {
    const e = price({ infill: 100, walls: 8 }).estimate;
    expect(e.materialCm3).toBeLessThanOrEqual(e.volumeCm3 * 1.05 + 1e-6);
  });
  it("charges setup once and discounts quantity", () => {
    const one = price({}), ten = price({ qty: 10 });
    expect(ten.lines.find((l) => l.id === "setup")!.amount).toBe(one.lines.find((l) => l.id === "setup")!.amount);
    expect(ten.unit).toBeLessThan(one.unit * 0.85);
    expect([1, 2, 5, 10, 20, 50].map(discountFor)).toEqual([0, 0.05, 0.1, 0.16, 0.22, 0.3]);
    expect(nextTier(5)?.from).toBe(10);
    expect(nextTier(50)).toBeNull();
  });
  it("prices powder by chamber share, not by infill", () => {
    const sls = switchTech(BASE_CONFIG, "sls");
    expect(quote(stats, sls).total).toBe(quote(stats, { ...sls, infill: 80, walls: 8 }).total);
  });
});

describe("limits", () => {
  it("blocks what does not fit and says the largest size", () => {
    const big = analyzeModel(box(400, 60, 60)).stats;
    const c = { ...BASE_CONFIG };
    const q = quote(big, c);
    expect(q.estimate.fits).toBe(false);
    expect(canOrder(diagnose(big, c, q.estimate))).toBe(false);
    const ok = { ...c, scale: Math.floor(q.estimate.maxScale * 1000) / 1000 };
    expect(canOrder(diagnose(big, ok, quote(big, ok).estimate))).toBe(true);
  });
  it("warns about thin walls after shrinking", () => {
    const thin = analyzeModel(box(40, 40, 1.4)).stats;
    const at = (scale: number) => { const c = { ...BASE_CONFIG, scale }; return diagnose(thin, c, quote(thin, c).estimate).find((f) => f.id === "walls")!.level; };
    expect(at(1)).toBe("ok");
    expect(at(0.5)).toBe("warn");
    expect(at(0.3)).toBe("stop");
  });
});

describe("order totals", () => {
  it("applies coupons and free shipping", () => {
    expect(orderTotals([100, 50], "locker", null)).toMatchObject({ items: 150, ship: 19, total: 169 });
    expect(orderTotals([100, 50], "locker", " modelly10 ")).toMatchObject({ couponOff: 15, total: 154 });
    expect(orderTotals([100], "courier", "SHIPFREE").total).toBe(100);
    expect(orderTotals([300], "locker", null).ship).toBe(0);
    // The threshold is what is actually paid, after the coupon.
    expect(orderTotals([300], "locker", "MODELLY10").ship).toBe(19);
    expect(orderTotals([], "courier", null).total).toBe(0);
  });
  it("skips Friday and Saturday", () => {
    expect(addWorkdays(new Date(2026, 11, 24), 1).getDay()).toBe(0);
  });
});
