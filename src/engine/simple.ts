/**
 * Simple Mode: purposes in, print parameters out, and back again.
 *
 * `applyPurpose` writes a full production profile into the canonical config.
 * `purposeOf` reads the config and says which purpose it currently is, or null
 * when an expert changed something, so Simple can say "custom" honestly.
 */
import { materialsFor, MATERIALS, nearestSwatch, TECHS } from "../data/materials";
import type { GeometryStats, MaterialId, PrintConfig, Purpose, PurposeId, TechId } from "../data/types";
import { maxScaleFor } from "./estimate";

export const PURPOSES: Purpose[] = [
  { id: "decor", name: "יפה למדף", tagline: "לקישוט, למתנה, לתצוגה", get: ["מראה נקי וצבע עמוק", "קל משקל"], mind: "לא מיועד לעומס או לשמש ישירה" },
  { id: "everyday", name: "לשימוש יומיומי", tagline: "מאוזן, מחזיק מכות קטנות", get: ["עמיד בלחות ובנפילות קטנות", "איזון טוב בין חוזק למחיר", "מתאים לשולחן, למטבח ולאמבטיה"] },
  { id: "strong", name: "חזק לעומס", tagline: "לתלות, להחזיק, להבריג", get: ["דפנות עבות ומילוי צפוף", "עומד בחום ובשמש"], mind: "קווי ההדפסה נראים מעט יותר" },
  { id: "detail", name: "חלק ומדויק", tagline: "לפרטים קטנים ולמשטח נקי", get: ["משטח חלק כמעט בלי קווים", "פרטים קטנים נשמרים"], mind: "עדין יותר, לא לזריקות" },
];

type Profile = Pick<PrintConfig, "tech" | "material" | "layer" | "infill" | "pattern" | "walls" | "orientation" | "supports" | "tolerance">;

const PROFILES: Record<PurposeId, Profile> = {
  decor: { tech: "fdm", material: "pla", layer: 0.16, infill: 10, pattern: "gyroid", walls: 2, orientation: "auto", supports: "tree", tolerance: "standard" },
  everyday: { tech: "fdm", material: "petg", layer: 0.2, infill: 20, pattern: "grid", walls: 3, orientation: "auto", supports: "auto", tolerance: "standard" },
  strong: { tech: "fdm", material: "asa", layer: 0.2, infill: 45, pattern: "gyroid", walls: 5, orientation: "strength", supports: "auto", tolerance: "standard" },
  detail: { tech: "sla", material: "resin", layer: 0.05, infill: 100, pattern: "grid", walls: 3, orientation: "auto", supports: "minimal", tolerance: "standard" },
};
/** Too big for the resin machine: finest filament profile instead. */
const DETAIL_LARGE: Profile = { tech: "fdm", material: "pla", layer: 0.12, infill: 15, pattern: "gyroid", walls: 3, orientation: "beauty", supports: "tree", tolerance: "standard" };

export function profileFor(purpose: PurposeId, stats: GeometryStats | null, scale: number): Profile {
  const p = PROFILES[purpose];
  if (purpose === "detail" && stats) {
    if (maxScaleFor(stats.orientations[p.orientation].dims, "sla") < scale) return DETAIL_LARGE;
  }
  return p;
}

/** Keep only combinations the workshop can actually print. */
export function normalize(config: PrintConfig): PrintConfig {
  const tech = TECHS[config.tech];
  const material = MATERIALS[config.material]?.tech === tech.id ? config.material : materialsFor(tech.id)[0].id;
  const next: PrintConfig = { ...config, material };
  next.color = nearestSwatch(config.color, material);
  next.accent = tech.id === "fdm" && config.accent ? nearestSwatch(config.accent, material) : null;
  if (!tech.layers.includes(config.layer)) next.layer = tech.defaultLayer;
  if (!MATERIALS[material].smoothing) next.smooth = false;
  if (MATERIALS[material].flexible) next.primer = false;
  next.infill = Math.min(100, Math.max(0, Math.round(config.infill)));
  next.walls = Math.min(8, Math.max(1, Math.round(config.walls)));
  next.qty = Math.min(200, Math.max(1, Math.round(config.qty) || 1));
  return next;
}

/**
 * `wanted` remembers the colours the customer picked, so going through a
 * material that lacks them and back does not lose the choice.
 */
export function applyPurpose(
  config: PrintConfig,
  purpose: PurposeId,
  stats: GeometryStats | null,
  wanted: { color: string; accent: string | null } = config,
): PrintConfig {
  return normalize({ ...config, ...profileFor(purpose, stats, config.scale), color: wanted.color, accent: wanted.accent });
}

const KEYS = ["tech", "material", "layer", "infill", "pattern", "walls", "orientation", "supports", "tolerance"] as const;

export function purposeOf(config: PrintConfig, stats: GeometryStats | null): PurposeId | null {
  for (const { id } of PURPOSES) {
    const p = profileFor(id, stats, config.scale);
    // Infill and walls do nothing outside FDM, so they cannot make it "custom".
    const keys = TECHS[p.tech].parametric ? KEYS : KEYS.filter((k) => !["infill", "pattern", "walls"].includes(k));
    if (keys.every((k) => p[k] === config[k])) return id;
  }
  return null;
}

/** Best plain-language reading of an expert setup, for the Simple summary. */
export function closestPurpose(config: PrintConfig): PurposeId {
  if (config.tech === "sla") return "detail";
  if (config.tech !== "fdm" || config.material === "asa" || config.walls >= 5 || config.infill >= 40) return "strong";
  if (config.material === "pla") return config.layer <= 0.12 ? "detail" : "decor";
  return "everyday";
}

export function switchTech(config: PrintConfig, tech: TechId, wanted?: { color: string; accent: string | null }): PrintConfig {
  return normalize({ ...config, ...wanted, tech, material: materialsFor(tech)[0].id, layer: TECHS[tech].defaultLayer });
}

export function switchMaterial(config: PrintConfig, material: MaterialId, wanted?: { color: string; accent: string | null }): PrintConfig {
  return normalize({ ...config, ...wanted, material });
}

export const BASE_CONFIG: PrintConfig = {
  scale: 1, ...PROFILES.everyday, color: "extruder", accent: null,
  cleanup: false, smooth: false, primer: false, qty: 1,
};
