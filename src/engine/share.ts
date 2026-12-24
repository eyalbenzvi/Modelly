/**
 * Share links, in the spirit of stlify's shareLink.ts: the link IS the data,
 * it lives in the hash so it never reaches a server, and everything read back
 * is validated before use.
 */
import { MATERIALS, SWATCHES, TECHS } from "../data/materials";
import type { PrintConfig } from "../data/types";
import { BASE_CONFIG, normalize } from "./simple";
import type { Quote } from "./pricing";

const ORDER = ["scale", "tech", "material", "color", "accent", "layer", "infill", "pattern", "walls", "orientation", "supports", "tolerance", "cleanup", "smooth", "primer", "qty"] as const;

export function encodeConfig(c: PrintConfig): string {
  const raw = ORDER.map((k) => {
    const v = c[k];
    return typeof v === "boolean" ? (v ? "1" : "0") : v === null ? "" : k === "scale" ? String(Math.round((v as number) * 1000)) : String(v);
  }).join("~");
  return btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const oneOf = <T extends string>(v: string, list: readonly T[], fallback: T): T => (list.includes(v as T) ? (v as T) : fallback);
const num = (v: string, min: number, max: number, fallback: number) => {
  const n = Number(v);
  return v !== "" && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

/** Returns null for anything that is not a Modelly configuration. */
export function decodeConfig(text: string): PrintConfig | null {
  let raw: string;
  try {
    raw = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  } catch {
    return null;
  }
  const v = raw.split("~");
  if (v.length !== ORDER.length) return null;
  const d = BASE_CONFIG;
  const colors = SWATCHES.map((s) => s.id);
  return normalize({
    scale: num(v[0], 10, 100000, 1000) / 1000,
    tech: oneOf(v[1], Object.keys(TECHS) as PrintConfig["tech"][], d.tech),
    material: oneOf(v[2], Object.keys(MATERIALS) as PrintConfig["material"][], d.material),
    color: oneOf(v[3], colors, d.color),
    accent: v[4] ? oneOf(v[4], colors, d.color) : null,
    layer: num(v[5], 0.02, 0.4, d.layer),
    infill: num(v[6], 0, 100, d.infill),
    pattern: oneOf(v[7], ["gyroid", "grid", "honeycomb"], d.pattern),
    walls: num(v[8], 1, 8, d.walls),
    orientation: oneOf(v[9], ["asis", "auto", "strength", "beauty"], d.orientation),
    supports: oneOf(v[10], ["auto", "tree", "minimal"], d.supports),
    tolerance: oneOf(v[11], ["loose", "standard", "tight"], d.tolerance),
    cleanup: v[12] === "1",
    smooth: v[13] === "1",
    primer: v[14] === "1",
    qty: num(v[15], 1, 200, 1),
  });
}

/** The downloadable quote summary. */
export function quoteDocument(name: string, config: PrintConfig, q: Quote, date = new Date()) {
  const e = q.estimate;
  const f = (v: number, d = 1) => Number(v.toFixed(d));
  return {
    shop: "Modelly",
    note: "אתר הדגמה. המסמך אינו הצעת מחיר מחייבת",
    date: date.toISOString().slice(0, 10),
    model: name,
    sizeMm: { x: f(e.dims.x), y: f(e.dims.y), z: f(e.dims.z) },
    config: { ...config, scale: f(config.scale, 3), technology: TECHS[config.tech].name, materialName: MATERIALS[config.material].name },
    estimate: { volumeCm3: f(e.volumeCm3), grams: f(e.grams), hours: f(e.hours), layers: e.layers, workingDays: q.days },
    price: { currency: "ILS", vatIncluded: true, lines: q.lines.map(({ label, detail, amount }) => ({ label, detail, amount })), unit: f(q.unit, 2), total: q.total },
  };
}
