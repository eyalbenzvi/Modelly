export type TechId = "fdm" | "sla" | "sls" | "mjf";
export type MaterialId = "pla" | "petg" | "asa" | "tpu" | "resin" | "tough" | "pa12" | "pa12mjf";
export type FinishId = "matte" | "silk" | "translucent" | "industrial";
export type InfillPattern = "gyroid" | "grid" | "honeycomb";
export type OrientationId = "asis" | "auto" | "strength" | "beauty";
export type SupportId = "auto" | "tree" | "minimal";
export type ToleranceId = "loose" | "standard" | "tight";
export type PurposeId = "decor" | "everyday" | "strong" | "detail";

/**
 * The one canonical configuration. Simple Mode is a projection of it (see
 * engine/simple.ts); Pro Mode edits it directly. There is no second state to
 * keep in sync, which is what makes switching modes lossless.
 */
export interface PrintConfig {
  /** Uniform scale relative to the source file. */
  scale: number;
  tech: TechId;
  material: MaterialId;
  color: string;
  /** Second colour, FDM only. */
  accent: string | null;
  layer: number;
  infill: number;
  pattern: InfillPattern;
  walls: number;
  orientation: OrientationId;
  supports: SupportId;
  tolerance: ToleranceId;
  /** Post-processing. Basic support removal is always included. */
  cleanup: boolean;
  smooth: boolean;
  primer: boolean;
  qty: number;
}

export interface Dims {
  x: number;
  y: number;
  z: number;
}

export interface OrientationStats {
  rotation: { xDeg: number; yDeg: number; zDeg: number };
  dims: Dims;
  overhangMm2: number;
  contactMm2: number;
  score: number;
}

/** Everything pricing and diagnostics need, measured once at scale 1. */
export interface GeometryStats {
  volumeMm3: number;
  areaMm2: number;
  triangles: number;
  dims: Dims;
  watertight: boolean;
  bodies: number;
  holes: number;
  badEdges: number;
  /** What the automatic repair did, in Hebrew. */
  repairs: string[];
  warnings: string[];
  /** 4th percentile of sampled wall thickness, mm. */
  thinMm: number;
  /** STL has no units; set when the file looks like cm / inch / metres. */
  unitHint: { factor: number; label: string; largestMm: number } | null;
  orientations: Record<OrientationId, OrientationStats>;
}

export interface Purpose {
  id: PurposeId;
  name: string;
  tagline: string;
  /** Plain-language promises shown in Simple Mode. */
  get: string[];
  /** What this choice is not good for. */
  mind?: string;
}
