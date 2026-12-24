/**
 * Adapter between Modelly and the geometry code vendored from stlify.
 *
 * stlify supplies the parsers, topology analysis, hole filling, ray casting
 * and orientation scoring. This file turns those into one call:
 * bytes in, printable mesh plus GeometryStats out. It is pure and runs in the
 * worker, in the browser and in Node (tests) alike.
 */
import { MeshBvh } from "@/lib/geometry/bvh";
import {
  meshDataBounds,
  meshDataSurfaceArea,
  meshDataVolume,
  signedMeshVolume,
  type MeshData,
} from "@/lib/geometry/meshData";
import { triangleAccessors } from "@/lib/geometry/analysis/meshMath";
import { rotateMeshForScoring, scoreOrientation } from "@/lib/geometry/analysis/orientation";
import { fillHoles } from "@/lib/geometry/repair/holeFill";
import {
  analyzeTopology,
  orientConsistently,
  removeDegenerateTriangles,
  removeDuplicateTriangles,
  removeUnusedVertices,
  splitNonManifoldVertices,
} from "@/lib/geometry/repair/topology";
import { parseObj } from "@/lib/import/obj";
import { parseStl } from "@/lib/import/stl";
import { parseThreeMf } from "@/lib/import/threeMF";
import { detectUnits, UNIT_LABEL_HE } from "@/lib/mjf/units";
import type { Dims, GeometryStats, OrientationStats } from "../data/types";

export type { MeshData };

export const OVERHANG_DEG = 45;
export const ACCEPTED = [".stl", ".obj", ".3mf"] as const;
export const MAX_FILE_MB = 100;

/** stlify copy uses em dashes; Modelly's voice does not. */
export const tidy = (s: string) => s.replace(/\s*—\s*/g, ", ").replace(/\.$/, "");

export class ModelError extends Error {}

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot < 0 ? "" : name.slice(dot).toLowerCase();
}

function mergeMeshes(meshes: MeshData[]): MeshData {
  const positions = new Float32Array(meshes.reduce((n, m) => n + m.positions.length, 0));
  const indices = new Uint32Array(meshes.reduce((n, m) => n + m.indices.length, 0));
  let p = 0;
  let i = 0;
  for (const m of meshes) {
    positions.set(m.positions, p);
    for (let k = 0; k < m.indices.length; k++) indices[i + k] = m.indices[k] + p / 3;
    p += m.positions.length;
    i += m.indices.length;
  }
  return { positions, indices };
}

function shifted(mesh: MeshData, dx: number, dy: number, dz: number): MeshData {
  const positions = new Float32Array(mesh.positions.length);
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = mesh.positions[i] + dx;
    positions[i + 1] = mesh.positions[i + 1] + dy;
    positions[i + 2] = mesh.positions[i + 2] + dz;
  }
  return { positions, indices: mesh.indices };
}

/** Parse any supported file. Every refusal is a Hebrew ModelError. */
export async function parseModel(
  buffer: ArrayBuffer,
  fileName: string,
): Promise<{ mesh: MeshData; warnings: string[] }> {
  const ext = extensionOf(fileName);
  try {
    if (ext === ".stl") return { mesh: parseStl(buffer).mesh, warnings: [] };
    if (ext === ".obj") {
      const { mesh, warningsHe } = parseObj(new TextDecoder().decode(buffer));
      return { mesh, warnings: warningsHe.map(tidy) };
    }
    if (ext === ".3mf") {
      const { objects, warningsHe } = await parseThreeMf(buffer);
      const bodies = objects.filter((o) => o.role === "model");
      if (bodies.length === 0) throw new ModelError("לא נמצא מודל בתוך קובץ ה-3MF");
      return {
        mesh: mergeMeshes(bodies.map((o) => shifted(o.mesh, o.position.x, o.position.y, o.position.z))),
        warnings: warningsHe.map(tidy),
      };
    }
  } catch (error) {
    if (error instanceof ModelError) throw error;
    const he = (error as { messageHe?: string }).messageHe;
    throw new ModelError(he ? tidy(he) : "לא הצלחנו לקרוא את הקובץ. נסו לייצא אותו מחדש כ-STL");
  }
  throw new ModelError("הסוג הזה לא נתמך. אפשר להעלות STL, OBJ או 3MF");
}

/**
 * The lossless stages of stlify's repairMesh plus hole filling. The Manifold
 * kernel and voxel remesh stages are left out: they need a WASM kernel, and
 * topology analysis already says whether the result is a closed solid.
 */
export function repair(input: MeshData): { mesh: MeshData; done: string[]; holesFound: number } {
  const first = analyzeTopology(input);
  if (first.isManifold && first.signedVolumeMm3 > 0) return { mesh: input, done: [], holesFound: 0 };
  const done: string[] = [];
  let mesh = input;

  const degenerate = removeDegenerateTriangles(mesh);
  const duplicate = removeDuplicateTriangles(degenerate.mesh);
  mesh = removeUnusedVertices(duplicate.mesh).mesh;
  const junk = degenerate.removed + duplicate.removed;
  if (junk > 0) done.push(junk === 1 ? "הוסר משולש מיותר אחד" : `הוסרו ${junk} משולשים מיותרים`);

  const split = splitNonManifoldVertices(mesh);
  mesh = split.mesh;
  if (split.split > 0) done.push(split.split === 1 ? "הופרדה נקודת מגע בעייתית אחת" : `הופרדו ${split.split} נקודות מגע בעייתיות`);

  const oriented = orientConsistently(mesh);
  mesh = oriented.mesh;
  if (oriented.flipped > 0) done.push(oriented.flipped === 1 ? "תוקן הכיוון של משולש אחד" : `תוקן הכיוון של ${oriented.flipped} משולשים`);

  const filled = fillHoles(mesh);
  mesh = filled.mesh;
  if (filled.filled > 0) done.push(filled.filled === 1 ? "נסגר חור אחד" : `נסגרו ${filled.filled} חורים`);

  if (signedMeshVolume(mesh) < 0) {
    const indices = mesh.indices.slice();
    for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
    mesh = { positions: mesh.positions, indices };
    done.push("המודל היה הפוך פנים החוצה ותוקן");
  }
  return { mesh, done, holesFound: first.boundaryLoops.length };
}

/** Centre in XY and rest on the plate. */
function restOffset(mesh: MeshData): [number, number, number] {
  const { min, max } = meshDataBounds(mesh);
  return [-(min.x + max.x) / 2, -(min.y + max.y) / 2, -min.z];
}

const dimsOf = (mesh: MeshData): Dims => {
  const { min, max } = meshDataBounds(mesh);
  return { x: max.x - min.x, y: max.y - min.y, z: max.z - min.z };
};

/**
 * Wall thickness by ray casting inward from sampled faces, as in stlify's
 * analyzeThickness but on its JS BVH instead of the WASM kernel. A low
 * percentile, not the minimum: a single sharp edge is not a thin wall.
 */
export function sampleThinnest(mesh: MeshData, maxSamples = 1600): number {
  const tris = triangleAccessors(mesh);
  const bvh = new MeshBvh(mesh);
  const step = Math.max(1, Math.floor(tris.count / maxSamples));
  const hits: { d: number; a: number }[] = [];
  let total = 0;
  for (let t = 0; t < tris.count; t += step) {
    const [nx, ny, nz] = tris.normal(t);
    if (nx === 0 && ny === 0 && nz === 0) continue;
    const [x, y, z] = tris.centroid(t);
    const back = 0.01;
    const hit = bvh.raycastClosest(
      { x: x - nx * back, y: y - ny * back, z: z - nz * back },
      { x: -nx, y: -ny, z: -nz },
    );
    if (!hit) continue;
    const a = tris.area(t);
    hits.push({ d: hit.distance + back, a });
    total += a;
  }
  if (hits.length === 0) return 0;
  hits.sort((p, q) => p.d - q.d);
  let acc = 0;
  for (const h of hits) {
    acc += h.a;
    if (acc >= total * 0.04) return h.d;
  }
  return hits[hits.length - 1].d;
}

/**
 * What the viewer paints red when someone asks "where?": wall thickness behind
 * every triangle (NaN where not sampled) and the edges that are not closed.
 */
export interface Marks {
  thickness: Float32Array;
  openEdges: Float32Array;
}

function measureMarks(mesh: MeshData, watertight: boolean, budget = 60_000): Marks {
  const tris = triangleAccessors(mesh);
  const bvh = new MeshBvh(mesh);
  const thickness = new Float32Array(tris.count).fill(NaN);
  const step = Math.max(1, Math.ceil(tris.count / budget));
  for (let t = 0; t < tris.count; t += step) {
    const [nx, ny, nz] = tris.normal(t);
    if (nx === 0 && ny === 0 && nz === 0) continue;
    const [x, y, z] = tris.centroid(t);
    const hit = bvh.raycastClosest({ x: x - nx * 0.01, y: y - ny * 0.01, z: z - nz * 0.01 }, { x: -nx, y: -ny, z: -nz });
    if (hit) thickness[t] = hit.distance + 0.01;
  }
  const open: number[] = [];
  if (!watertight) {
    const { indices, positions } = mesh;
    const uses = new Map<string, number>();
    for (let i = 0; i < indices.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const a = indices[i + k], b = indices[i + ((k + 1) % 3)];
        const key = a < b ? `${a},${b}` : `${b},${a}`;
        uses.set(key, (uses.get(key) ?? 0) + 1);
      }
    }
    for (const [key, n] of uses) {
      if (n === 2) continue;
      for (const v of key.split(",")) open.push(...positions.subarray(Number(v) * 3, Number(v) * 3 + 3));
    }
  }
  return { thickness, openEdges: new Float32Array(open) };
}

const ROTATIONS = [
  { xDeg: 0, yDeg: 0, zDeg: 0 },
  { xDeg: 90, yDeg: 0, zDeg: 0 },
  { xDeg: -90, yDeg: 0, zDeg: 0 },
  { xDeg: 0, yDeg: 90, zDeg: 0 },
  { xDeg: 0, yDeg: -90, zDeg: 0 },
  { xDeg: 180, yDeg: 0, zDeg: 0 },
];

function orientationSet(mesh: MeshData, designedPose: boolean): GeometryStats["orientations"] {
  const all: OrientationStats[] = ROTATIONS.map((rotation) => {
    const rotated = rotateMeshForScoring(mesh, rotation);
    const s = scoreOrientation(rotated, OVERHANG_DEG);
    return { rotation, dims: dimsOf(rotated), overhangMm2: s.overhangAreaMm2, contactMm2: s.contactAreaMm2, score: s.score };
  });
  const asis = all[0];
  const by = (f: (o: OrientationStats) => number) => all.reduce((a, b) => (f(b) < f(a) - 1e-6 ? b : a));
  return {
    asis,
    // Catalogue models are drawn in their best print pose already.
    auto: designedPose ? asis : by((o) => -o.score),
    // Low and flat: load runs along the layers instead of peeling them apart.
    strength: by((o) => o.dims.z + o.overhangMm2 * 1e-4),
    // Fewest supported faces means fewest marks on the surface.
    beauty: by((o) => o.overhangMm2 + (o === asis ? -1 : 0)),
  };
}

export interface LoadedModel {
  mesh: MeshData;
  accent: MeshData | null;
  stats: GeometryStats;
  /** Uploads only; missing on files stored before this existed. */
  marks?: Marks;
}

export function analyzeModel(
  source: MeshData,
  accentSource: MeshData | null = null,
  options: { designedPose?: boolean; warnings?: string[] } = {},
): LoadedModel {
  const fixed = repair(source);
  const fixedAccent = accentSource ? repair(accentSource) : null;
  const joined = fixedAccent ? mergeMeshes([fixed.mesh, fixedAccent.mesh]) : fixed.mesh;
  const offset = restOffset(joined);
  const whole = shifted(joined, ...offset);
  const topology = analyzeTopology(whole);
  const units = detectUnits(whole);

  const stats: GeometryStats = {
    volumeMm3: meshDataVolume(whole),
    areaMm2: meshDataSurfaceArea(whole),
    triangles: whole.indices.length / 3,
    dims: dimsOf(whole),
    watertight: topology.isManifold,
    bodies: topology.componentCount,
    holes: fixed.holesFound,
    badEdges: topology.nonManifoldEdgeCount + topology.boundaryEdgeCount,
    repairs: fixed.done,
    warnings: options.warnings ?? [],
    thinMm: sampleThinnest(whole),
    unitHint: units.confident
      ? null
      : { factor: units.scaleToMm, label: UNIT_LABEL_HE[units.suggested], largestMm: units.largestMm },
    orientations: orientationSet(whole, options.designedPose ?? false),
  };
  if (!(stats.volumeMm3 > 0)) throw new ModelError("המודל ריק מנפח. צריך גוף סגור כדי להדפיס");
  return {
    mesh: shifted(fixed.mesh, ...offset),
    accent: fixedAccent ? shifted(fixedAccent.mesh, ...offset) : null,
    stats,
    marks: options.designedPose || accentSource ? undefined : measureMarks(whole, stats.watertight),
  };
}

/** Convert a model read in the wrong unit. Analysis is redone, not guessed. */
export function rescaleModel(model: LoadedModel, factor: number): LoadedModel {
  const grow = (m: MeshData): MeshData => ({ positions: m.positions.map((v) => v * factor), indices: m.indices });
  const next = analyzeModel(grow(model.mesh), model.accent && grow(model.accent), { warnings: model.stats.warnings });
  return { ...next, stats: { ...next.stats, repairs: model.stats.repairs, holes: model.stats.holes, unitHint: null } };
}
