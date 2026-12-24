/**
 * Material and time estimate for one part.
 *
 * Follows stlify's estimateDetailed (shell prints solid, the interior at the
 * infill percentage, time from volumetric flow plus a per-layer cost, resin
 * timed per layer) with two changes the shop needs:
 *  - the shell comes from real surface area and the chosen wall count, so the
 *    Pro "walls" control moves the price; stlify uses three fixed walls.
 *  - powder parts are charged by their share of the chamber, which is how
 *    stlify's mjf/cost.ts reasons about HP builds.
 */
import { MATERIALS, TECHS } from "../data/materials";
import type { Dims, GeometryStats, PrintConfig } from "../data/types";

const LINE_WIDTH = 0.45;
const SPEED_MM_S = 105;
const SECONDS_PER_LAYER = 5;
const WASTE = 1.05;
const PATTERN = { gyroid: { v: 1, t: 1.08 }, grid: { v: 1, t: 1 }, honeycomb: { v: 1.1, t: 1.22 } } as const;
const SUPPORT_DENSITY = { auto: 0.13, tree: 0.075, minimal: 0.045 } as const;
/** Resin and powder parts are hollowed to this shell when they are bulky. */
const HOLLOW_SHELL = { sla: 2.4, sls: 3, mjf: 3 } as const;

export interface Estimate {
  /** Size as the customer sees it (file pose). */
  dims: Dims;
  /** Size on the machine (print pose). */
  plate: Dims;
  volumeCm3: number;
  areaCm2: number;
  materialCm3: number;
  supportCm3: number;
  grams: number;
  layers: number;
  /** Machine hours for one part. Powder: hours of its chamber share. */
  hours: number;
  chamberCm3: number;
  fits: boolean;
  /** Largest scale that still fits the machine. */
  maxScale: number;
  overhangCm2: number;
  thinMm: number;
}

const scaled = (d: Dims, s: number): Dims => ({ x: d.x * s, y: d.y * s, z: d.z * s });

export function maxScaleFor(plate: Dims, tech: PrintConfig["tech"]): number {
  const b = TECHS[tech].build;
  const [w1, w2] = [Math.max(plate.x, plate.y), Math.min(plate.x, plate.y)];
  const [b1, b2] = [Math.max(b.x, b.y), Math.min(b.x, b.y)];
  return Math.min(b1 / w1, b2 / w2, b.z / plate.z);
}

export function estimate(stats: GeometryStats, config: PrintConfig): Estimate {
  const s = config.scale;
  const tech = TECHS[config.tech];
  const material = MATERIALS[config.material];
  const pose = stats.orientations[config.orientation];
  const dims = scaled(stats.dims, s);
  const plate = scaled(pose.dims, s);
  const volume = stats.volumeMm3 * s ** 3;
  const area = stats.areaMm2 * s ** 2;
  const overhang = pose.overhangMm2 * s ** 2;
  const layers = Math.max(1, Math.ceil(plate.z / config.layer));

  let materialMm3: number;
  let supportMm3 = 0;
  let hours: number;

  if (config.tech === "fdm") {
    const skin = Math.max(4 * config.layer, 0.8);
    const shellT = 0.75 * config.walls * LINE_WIDTH + 0.25 * skin;
    // Saturating: thin parts are all shell, bulky parts approach area × t.
    const shell = volume * (1 - Math.exp((-area * shellT) / volume));
    materialMm3 = shell + Math.max(0, volume - shell) * Math.min(1, (config.infill / 100) * PATTERN[config.pattern].v);
    supportMm3 = Math.min(volume, overhang * plate.z * 0.3 * SUPPORT_DENSITY[config.supports]);
    const purge = config.accent ? 9000 : 0;
    const flow = SPEED_MM_S * LINE_WIDTH * config.layer * material.speed;
    const extruded = materialMm3 * PATTERN[config.pattern].t + supportMm3 + purge;
    hours = extruded / flow / 3600 + (layers * SECONDS_PER_LAYER) / 3600 + (config.accent ? 0.6 : 0);
    materialMm3 += purge;
  } else {
    const t = HOLLOW_SHELL[config.tech];
    const shell = volume * (1 - Math.exp((-area * t) / volume));
    materialMm3 = shell + (volume - shell) * 0.12;
    if (config.tech === "sla") {
      supportMm3 = Math.min(volume * 0.5, overhang * plate.z * 0.25 * SUPPORT_DENSITY[config.supports] * 0.5);
      hours = (layers * 6.5) / 3600 / material.speed + 0.35;
    } else {
      const build = tech.build;
      const share = (plate.x * plate.y * plate.z) / (build.x * build.y * build.z) / 0.55;
      hours = 16 * share;
    }
  }

  const materialCm3 = (materialMm3 / 1000) * WASTE;
  const supportCm3 = supportMm3 / 1000;
  return {
    dims,
    plate,
    volumeCm3: volume / 1000,
    areaCm2: area / 100,
    materialCm3,
    supportCm3,
    grams: (materialCm3 + supportCm3) * material.density,
    layers,
    hours,
    chamberCm3: (plate.x * plate.y * plate.z) / 1000,
    fits: maxScaleFor(plate, config.tech) >= 0.9999,
    maxScale: maxScaleFor(pose.dims, config.tech),
    overhangCm2: overhang / 100,
    thinMm: stats.thinMm * s,
  };
}
