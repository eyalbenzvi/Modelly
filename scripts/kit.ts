/** Solid-modelling kit shared by every catalogue model: Manifold plus a few shapes. */
import { mkdirSync, writeFileSync } from "node:fs";
import Module from "manifold-3d";
import { analyzeTopology } from "@/lib/geometry/repair/topology";
import { parseModel } from "../src/engine/geometry";

const wasm = await Module();
wasm.setup();
export const { Manifold, CrossSection, Mesh } = wasm;
export type Solid = InstanceType<typeof Manifold>;
export type Shape = InstanceType<typeof CrossSection>;
export type V3 = [number, number, number];
export type V2 = [number, number];

export const OUT = new URL("../public/models/", import.meta.url);
mkdirSync(OUT, { recursive: true });

// ---------------------------------------------------------------- helpers

export function solidFrom(verts: number[], tris: number[]): Solid {
  return new Manifold(
    new Mesh({ numProp: 3, vertProperties: new Float32Array(verts), triVerts: new Uint32Array(tris) }),
  );
}

/** Closed solid from a radius function on a (theta, z) grid. */
export function radial(r: (th: number, z: number) => number, h: number, nt: number, nz: number, z0 = 0): Solid {
  const v: number[] = [];
  const t: number[] = [];
  for (let j = 0; j <= nz; j++) {
    const z = z0 + (h * j) / nz;
    for (let i = 0; i < nt; i++) {
      const th = (i / nt) * Math.PI * 2;
      const rr = r(th, z);
      v.push(rr * Math.cos(th), rr * Math.sin(th), z);
    }
  }
  const bottom = v.length / 3;
  v.push(0, 0, z0);
  const top = bottom + 1;
  v.push(0, 0, z0 + h);
  const at = (i: number, j: number) => j * nt + (i % nt);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nt; i++) {
      t.push(at(i, j), at(i + 1, j), at(i + 1, j + 1));
      t.push(at(i, j), at(i + 1, j + 1), at(i, j + 1));
    }
  for (let i = 0; i < nt; i++) {
    t.push(bottom, at(i + 1, 0), at(i, 0));
    t.push(top, at(i, nz), at(i + 1, nz));
  }
  return solidFrom(v, t);
}

/** Antiprism stack: alternating rings give the triangular gem facets. */
export function faceted(rings: [z: number, r: number][], n: number): Solid {
  const v: number[] = [];
  const t: number[] = [];
  rings.forEach(([z, r], j) => {
    for (let i = 0; i < n; i++) {
      const th = ((i + (j % 2) / 2) / n) * Math.PI * 2;
      v.push(r * Math.cos(th), r * Math.sin(th), z);
    }
  });
  const at = (i: number, j: number) => j * n + (((i % n) + n) % n);
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < n; i++) {
      if (j % 2 === 0) {
        t.push(at(i, j), at(i + 1, j), at(i, j + 1));
        t.push(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1));
      } else {
        t.push(at(i, j), at(i + 1, j), at(i + 1, j + 1));
        t.push(at(i, j), at(i + 1, j + 1), at(i, j + 1));
      }
    }
  const last = rings.length - 1;
  for (let i = 1; i < n - 1; i++) {
    t.push(at(0, 0), at(i + 1, 0), at(i, 0));
    t.push(at(0, last), at(i, last), at(i + 1, last));
  }
  return solidFrom(v, t);
}

export const rrect = (w: number, d: number, r: number, seg = 40): Shape =>
  CrossSection.square([w - 2 * r, d - 2 * r], true).offset(r, "Round", 2, seg);

/** Vertical rounded box with a small chamfered top and bottom edge. */
export function slab(w: number, d: number, h: number, r: number, c = 1.2): Solid {
  const at = (inset: number, z: number) =>
    rrect(w - 2 * inset, d - 2 * inset, Math.max(0.3, r - inset)).extrude(0.01).translate([0, 0, z]);
  return Manifold.hull([at(c, 0), at(0, c), at(0, h - c - 0.01), at(c, h - 0.01)]);
}

/** Thick polyline in 2D with round joints. */
export function stroke(points: V2[], w: number, seg = 28): Shape {
  const dots = points.map((p) => CrossSection.circle(w / 2, seg).translate(p));
  const parts: Shape[] = [];
  for (let i = 0; i < dots.length - 1; i++) parts.push(CrossSection.hull([dots[i], dots[i + 1]]));
  return CrossSection.union(parts);
}

/** Extrude a side profile drawn as (y, z) symmetrically along X, soft edges. */
export function sideways(profile: Shape, width: number, c = 1): Solid {
  const body = Manifold.union([
    profile.extrude(width - 2 * c).translate([0, 0, c]),
    profile.offset(-c, "Round", 2, 24).extrude(width),
  ]);
  // (x=y', y=z', z=x') -> stand the profile up
  return body.translate([0, 0, -width / 2]).rotate([90, 0, 90]);
}

export const cylY = (r: number, len: number, seg = 48) =>
  Manifold.cylinder(len, r, r, seg, true).rotate([90, 0, 0]);

// signed distance helpers (positive inside, as levelSet expects)
export const len3 = (x: number, y: number, z: number) => Math.hypot(x, y, z);
export const ellipsoid = (p: V3, c: V3, r: V3) => {
  const k = len3((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]);
  return (1 - k) * Math.min(...r);
};
export const capsule = (p: V3, a: V3, b: V3, ra: number, rb: number) => {
  const ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const pa = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const t = Math.max(0, Math.min(1, (pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2]) / (ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2)));
  return ra + (rb - ra) * t - len3(pa[0] - ba[0] * t, pa[1] - ba[1] * t, pa[2] - ba[2] * t);
};
export const smax = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.max(a, b) + (h * h * k) / 4;
};
export const level = (f: (p: V3) => number, min: V3, max: V3, edge: number) =>
  Manifold.levelSet((p) => f(p as unknown as V3), { min, max }, edge);
export const flatBelow = (s: Solid, z: number) => s.trimByPlane([0, 0, 1], z);

// ----------------------------------------------------------------- output

export function toStl(solid: Solid): Buffer {
  const mesh = solid.getMesh();
  const n = mesh.triVerts.length / 3;
  const buf = Buffer.alloc(84 + n * 50);
  buf.write("Modelly catalogue model (mm)", 0, "ascii");
  buf.writeUInt32LE(n, 80);
  const p = mesh.vertProperties;
  const s = mesh.numProp;
  for (let t = 0; t < n; t++) {
    const o = 84 + t * 50;
    const v = [0, 1, 2].map((k) => {
      const i = mesh.triVerts[t * 3 + k] * s;
      return [p[i], p[i + 1], p[i + 2]];
    });
    const u = v[1].map((q, i) => q - v[0][i]);
    const w = v[2].map((q, i) => q - v[0][i]);
    const nrm = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...nrm) || 1;
    [...nrm.map((q) => q / l), ...v.flat()].forEach((q, i) => buf.writeFloatLE(q, o + i * 4));
  }
  return buf;
}

const only = process.argv.slice(2);
/** `npm run models -- cat owl` rebuilds only those. */
export const wanted = (name: string) => only.length === 0 || only.includes(name.replace(/-accent$/, ""));

/** Single-precision STL can pinch two close vertices together; this spots it. */
async function closed(data: Buffer): Promise<boolean> {
  const { mesh } = await parseModel(data.buffer.slice(data.byteOffset, data.byteOffset + data.length) as ArrayBuffer, "x.stl");
  return analyzeTopology(mesh).isManifold;
}

export async function save(name: string, solid: Solid, tolerance = 0.012) {
  if (!wanted(name)) return;
  let out = solid.simplify(tolerance);
  let data = toStl(out);
  for (const k of [1.8, 2.7, 0.6, 3.6, 5]) {
    if (await closed(data)) break;
    out = solid.simplify(tolerance * k);
    data = toStl(out);
  }
  if (!(await closed(data))) console.warn(`${name}: NOT CLOSED`);
  writeFileSync(new URL(`${name}.stl`, OUT), data);
  const b = out.boundingBox();
  const dim = [0, 1, 2].map((i) => (b.max[i] - b.min[i]).toFixed(0)).join("x");
  console.log(name.padEnd(20), dim.padEnd(13), `${out.numTri()} tris`, `${(out.volume() / 1000).toFixed(1)} cm3`, `${(data.length / 1024).toFixed(0)}KB`);
}


// ------------------------------------------------------------ more shapes

export const circle = (r: number, at: V2 = [0, 0], seg = 48) => CrossSection.circle(r, seg).translate(at);
export const cyl = (r: number, h: number, at: V3 = [0, 0, 0], seg = 64) => Manifold.cylinder(h, r, r, seg).translate(at);
export const cylX = (r: number, len: number, at: V3 = [0, 0, 0], seg = 48) => Manifold.cylinder(len, r, r, seg, true).rotate([0, 90, 0]).translate(at);
export const ball = (r: number, at: V3 = [0, 0, 0], seg = 28) => Manifold.sphere(r, seg).translate(at);
export const cube = (size: V3, at: V3 = [0, 0, 0]) => Manifold.cube(size, true).translate(at);
export const all = (parts: Solid[]) => Manifold.union(parts);
export const polar = (r: number, deg: number): V2 => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
/** `n` copies around Z. */
export const around = (n: number, s: Solid, from = 0) => all(Array.from({ length: n }, (_, i) => s.rotate([0, 0, from + (i * 360) / n])));

const area = (p: V2[]) => p.reduce((a, [x, y], i) => a + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0);
export const poly = (points: V2[]) => new CrossSection([area(points) < 0 ? [...points].reverse() : points]);
/** Turned part from an (r, z) outline in either winding. */
export const lathe = (points: V2[], seg = 96) => poly(points).revolve(seg);

/** A flat drawing in (x, z), standing up, `depth` thick, front face at y = front. */
export const upright = (shape: Shape, depth: number, front = 0) => shape.extrude(depth).rotate([90, 0, 0]).translate([0, front + depth, 0]);

export const star = (n: number, ro: number, ri: number) => poly(Array.from({ length: n * 2 }, (_, i) => polar(i % 2 ? ri : ro, 90 + (i * 180) / n)));
export const heart = (size: number, seg = 90) =>
  poly(Array.from({ length: seg }, (_, i) => {
    const t = (i / seg) * Math.PI * 2;
    return [(16 * Math.sin(t) ** 3 * size) / 32, ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * size) / 32] as V2;
  }));

export interface Model {
  main: Solid;
  accent?: Solid;
  tolerance?: number;
}
export type Models = Record<string, () => Model>;
