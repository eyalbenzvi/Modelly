import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { MATERIALS, swatch, TECHS } from "../src/data/materials";
import type { GeometryStats, MaterialId, PrintConfig, TechId } from "../src/data/types";
import { decodeConfig, encodeConfig } from "../src/engine/share";
import { applyPurpose, BASE_CONFIG, normalize, purposeOf, PURPOSES, switchMaterial, switchTech } from "../src/engine/simple";
import { product } from "./helpers";

let stats: GeometryStats;
beforeAll(async () => { stats = (await product("whale")).stats; });

describe("purpose mapping", () => {
  it("round-trips every purpose", () => {
    for (const { id } of PURPOSES) expect(purposeOf(applyPurpose(BASE_CONFIG, id, stats), stats)).toBe(id);
  });
  it("keeps size, quantity and finishing", () => {
    const c = applyPurpose({ ...BASE_CONFIG, scale: 0.8, qty: 7, primer: true }, "strong", stats);
    expect(c).toMatchObject({ scale: 0.8, qty: 7, primer: true, material: "asa", walls: 5 });
  });
  it("reports an expert change as custom", () => {
    const c = applyPurpose(BASE_CONFIG, "everyday", stats);
    expect(purposeOf({ ...c, infill: 35 }, stats)).toBeNull();
    // Colour, size and quantity are not production parameters.
    expect(purposeOf({ ...c, qty: 9, scale: 1.2 }, stats)).toBe("everyday");
  });
  it("falls back to fine FDM when resin cannot fit the part", () => {
    expect(applyPurpose({ ...BASE_CONFIG, scale: 1 }, "detail", stats).tech).toBe("sla");
    expect(applyPurpose({ ...BASE_CONFIG, scale: 2.5 }, "detail", stats)).toMatchObject({ tech: "fdm", layer: 0.12 });
  });
});

describe("valid combinations", () => {
  it("only ever yields a stocked colour and a supported layer", () => {
    for (const t of Object.keys(TECHS) as TechId[]) {
      const c = switchTech({ ...BASE_CONFIG, color: "blush", accent: "gold" }, t);
      expect(TECHS[t].layers).toContain(c.layer);
      expect(swatch(c.color).materials).toContain(c.material);
      if (t !== "fdm") expect(c.accent).toBeNull();
    }
    for (const m of Object.keys(MATERIALS) as MaterialId[]) {
      const c = switchMaterial(switchTech(BASE_CONFIG, MATERIALS[m].tech), m);
      expect(c.material).toBe(m);
      expect(swatch(c.color).materials).toContain(m);
    }
  });
  it("drops finishing a material cannot take", () => {
    expect(normalize({ ...BASE_CONFIG, material: "tpu", smooth: true, primer: true })).toMatchObject({ smooth: false, primer: false });
  });
});

describe("share links", () => {
  it("round-trips a configuration", () => {
    const c: PrintConfig = { ...applyPurpose({ ...BASE_CONFIG, accent: "chalk", scale: 1.235, qty: 12, smooth: true }, "decor", stats) };
    expect(decodeConfig(encodeConfig(c))).toEqual(c);
  });
  it("rejects junk and clamps hostile values", () => {
    expect(decodeConfig("%%%")).toBeNull();
    expect(decodeConfig(btoa("hello"))).toBeNull();
    const evil = decodeConfig(btoa("1e99~warp~gold~nope~~9~999~x~99~y~z~w~1~1~1~1e9"))!;
    expect(evil).toMatchObject({ tech: "fdm", infill: 100, walls: 8, qty: 200, scale: 100 });
    expect(swatch(evil.color).materials).toContain(evil.material);
  });
});

describe("studio store", () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v), removeItem: (k: string) => data.delete(k) });
    vi.resetModules();
  });
  it("switching modes leaves the configuration untouched", async () => {
    const { useStudio } = await import("../src/state/studio");
    const s = useStudio.getState();
    s.ensure("whale", stats);
    s.patch("whale", { infill: 35, scale: 1.1 });
    const before = useStudio.getState().configs.whale;
    s.setMode("pro");
    s.setMode("simple");
    expect(useStudio.getState().configs.whale).toBe(before);
  });
  it("remembers the chosen colours across a material that lacks them", async () => {
    const { useStudio } = await import("../src/state/studio");
    const s = useStudio.getState();
    s.ensure("whale", stats);
    s.patch("whale", { color: "blush", accent: "gold" });
    s.purpose("whale", "detail", stats);
    expect(useStudio.getState().configs.whale.accent).toBeNull();
    s.purpose("whale", "decor", stats);
    expect(useStudio.getState().configs.whale).toMatchObject({ color: "blush", accent: "gold" });
  });
});
