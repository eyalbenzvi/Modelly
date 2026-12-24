import { describe, expect, it } from "vitest";
import type { GeometryStats, PrintConfig } from "../src/data/types";
import { PRODUCTS } from "../src/data/products";
import { searchProducts } from "../src/data/search";
import { canOrder, diagnose, explainFailure, type FindingId } from "../src/engine/diagnostics";
import { estimate } from "../src/engine/estimate";
import { analyzeModel } from "../src/engine/geometry";
import { BASE_CONFIG } from "../src/engine/simple";
import { box, product } from "./helpers";

const check = (stats: GeometryStats, config: PrintConfig, options = {}) => diagnose(stats, config, estimate(stats, config), options);
const get = (stats: GeometryStats, config: PrintConfig, id: FindingId, options = {}) => check(stats, config, options).find((f) => f.id === id);
const solid = (x: number, y: number, z: number) => analyzeModel(box(x, y, z)).stats;
const at = (config: Partial<PrintConfig>) => ({ ...BASE_CONFIG, ...config });

describe("guidance", () => {
  it("asks for the size first and says nothing else until it is known", () => {
    const stats = solid(2, 2, 2);
    const list = check(stats, BASE_CONFIG);
    expect(list.map((f) => f.id)).toEqual(["units"]);
    expect(list[0].fixes.length).toBeGreaterThan(0);
    expect(list[0].fixes.every((f) => f.factor)).toBe(true);
    expect(canOrder(list)).toBe(false);
    expect(get(stats, BASE_CONFIG, "units", { accepted: ["units"] })).toBeUndefined();
  });

  it("offers only fixes that really solve the problem", () => {
    const cases: [GeometryStats, PrintConfig, FindingId][] = [
      [solid(60, 60, 0.6), BASE_CONFIG, "walls"],
      [solid(60, 60, 0.35), BASE_CONFIG, "walls"],
      [solid(400, 60, 60), BASE_CONFIG, "fit"],
      [solid(300, 60, 60), at({ tech: "sla", material: "resin", layer: 0.05 }), "fit"],
    ];
    for (const [stats, config, id] of cases) {
      const f = get(stats, config, id)!;
      expect(f.level, id).not.toBe("ok");
      expect(f.fixes.length, id).toBeGreaterThan(0);
      for (const fix of f.fixes) {
        const after = get(stats, fix.config!, id);
        expect(after === undefined || after.level === "ok", `${id}: ${fix.label}`).toBe(true);
      }
    }
  });

  it("lets a warning be accepted, but never a stop", () => {
    const thin = solid(60, 60, 0.6);
    expect(get(thin, BASE_CONFIG, "walls")!.keep).toBeTruthy();
    expect(get(thin, BASE_CONFIG, "walls", { accepted: ["walls"] })!.level).toBe("ok");
    const paper = solid(60, 60, 0.2);
    expect(get(paper, BASE_CONFIG, "walls")!.keep).toBeUndefined();
    expect(get(paper, BASE_CONFIG, "walls", { accepted: ["walls"] })!.level).toBe("stop");
  });

  it("always leaves the customer something to do", () => {
    const odd = { ...solid(30, 30, 30), watertight: false, badEdges: 12 };
    for (const stats of [odd, solid(2, 2, 2), solid(900, 900, 900), solid(60, 60, 0.2)]) {
      for (const f of check(stats, BASE_CONFIG).filter((x) => x.level !== "ok")) {
        expect(f.what && f.why).toBeTruthy();
        expect(f.fixes.length > 0 || f.keep || f.diy, f.id).toBeTruthy();
      }
    }
  });

  it("keeps marks for uploads: thickness per triangle, open edges", () => {
    const { marks, mesh } = analyzeModel(box(40, 40, 1));
    expect(marks!.thickness.length).toBe(mesh.indices.length / 3);
    expect(Math.min(...marks!.thickness)).toBeCloseTo(1, 1);
    expect(marks!.openEdges.length).toBe(0);
  });

  it("explains unreadable files by kind", () => {
    expect(explainFailure("part.STEP", "x").title).toContain("STEP");
    expect(explainFailure("a.gcode", "x").title).toContain("הוראות");
    expect(explainFailure("a.stl", "הקובץ ריק").title).toBe("הקובץ ריק");
    expect(explainFailure("a.stl", "המודל ריק מנפח. צריך גוף").title).toContain("משטח");
    for (const n of ["a.step", "a.zip", "a.png", "a.stl", "a.xyz", "noext"]) expect(explainFailure(n, "x").steps.length).toBeGreaterThan(0);
  });
});

describe("catalogue", () => {
  it.each([PRODUCTS.map((p) => p.id).slice(0, 70), PRODUCTS.map((p) => p.id).slice(70)])("our own models raise nothing at their default settings", async (...ids) => {
    for (const id of ids) {
      const { stats } = await product(id);
      const open = check(stats, at({ scale: 1 }), { catalogue: true }).filter((f) => f.level !== "ok");
      expect(open.map((f) => `${id}: ${f.title} ${f.what}`)).toEqual([]);
    }
  }, 30_000);

  it("finds products by name, tag, category and plural", () => {
    const ids = (q: string) => searchProducts(PRODUCTS, q).map((p) => p.id);
    expect(ids("מקדחים")).toContain("drillstand");
    expect(ids("כלי עבודה").length).toBeGreaterThanOrEqual(17);
    expect(ids("חתול")[0]).toBe("cat");
    expect(ids("  ")).toHaveLength(PRODUCTS.length);
    expect(ids("קרוקודיל")).toEqual([]);
  });
});
