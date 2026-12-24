/**
 * Generates every catalogue model as a real binary STL (mm, Z up, resting on
 * z = 0), using the same Manifold kernel stlify uses. The files go through the
 * exact pipeline an upload goes through, so catalogue prices are real quotes.
 *
 *   npm run models              everything
 *   npm run models -- cat owl   only some
 */
import { writeFileSync } from "node:fs";
import { characters } from "./catalog/characters";
import { gifts } from "./catalog/gifts";
import { household } from "./catalog/household";
import { more } from "./catalog/more";
import { tools } from "./catalog/tools";
import { workshop } from "./catalog/workshop";
import { Manifold, CrossSection, OUT, radial, faceted, rrect, slab, stroke, sideways, cylY, len3, ellipsoid, capsule, smax, level, flatBelow, save, wanted, type V2, type V3, type Solid } from "./kit";

// ---------------------------------------------------------------- planter
{
  const rings: [number, number][] = [[3, 38], [27, 57], [54, 62], [80, 55], [98, 50]];
  const inner: [number, number][] = [[7, 31], [27, 50], [54, 55], [80, 48], [99, 43.5]];
  const pot = faceted(rings, 9).subtract(faceted(inner, 9));
  const drains = Manifold.union([0, 1, 2, 3, 4].map((i) => {
    const a = (i / 5) * Math.PI * 2;
    return Manifold.cylinder(20, 3, 3, 24).translate([16 * Math.cos(a), 16 * Math.sin(a), -2]);
  }));
  await save("planter", pot.subtract(drains));
  const dish = Manifold.cylinder(13, 45, 52, 96)
    .subtract(Manifold.cylinder(13, 41.5, 49.5, 96).translate([0, 0, 2.9]));
  await save("planter-accent", dish);
}

// ------------------------------------------------------------------- vase
{
  const H = 168;
  const base = (z: number) => {
    const u = z / H;
    return 31 + 17 * Math.sin(Math.PI * Math.min(1, u * 1.12) ** 0.85) - 5 * u + 9 * Math.max(0, u - 0.8) ** 1.2 * 6;
  };
  const outer = radial((th, z) => base(z) + 2.6 * Math.cos(12 * (th + (z / H) * 1.5)) * Math.min(1, z / 16 + 0.15), H, 144, 44);
  const inner = radial((_t, z) => base(z) - 5.4, H, 60, 24, 3.2);
  await save("vase", outer.subtract(inner), 0.03);
}

// -------------------------------------------------------------- headphones
{
  const base = slab(118, 104, 12, 34, 2.4);
  await save("headphones-accent", base.subtract(slab(36.4, 22.4, 30, 8, 0.5).translate([0, 14, 6])));
  const stem = Manifold.hull([
    slab(36, 22, 4, 8, 0.6).translate([0, 14, 6]),
    slab(32, 20, 4, 8, 0.6).translate([0, 8, 100]),
    slab(40, 30, 4, 10, 0.6).translate([0, 2, 196]),
  ]);
  const arc: V2[] = [];
  for (let a = 8; a <= 172; a += 4) arc.push([50 * Math.cos((a * Math.PI) / 180), 50 * Math.sin((a * Math.PI) / 180)]);
  const arch = stroke(arc, 12, 40);
  const lip = stroke(arc, 15.5, 40);
  const saddle = Manifold.union([
    arch.extrude(48),
    lip.extrude(5),
    lip.extrude(5).translate([0, 0, 43]),
  ]).translate([0, 0, -24]).rotate([90, 0, 0]).translate([0, 0, 153]);
  const slot = slab(13, 60, 96, 6.4, 0.4).translate([0, 10, 48]);
  await save("headphones", stem.subtract(slot).add(saddle), 0.03);
}

// ------------------------------------------------------------------ cables
{
  const w = 132;
  const prof = CrossSection.hull([
    CrossSection.circle(3, 32).translate([-19, 6]),
    CrossSection.circle(3, 32).translate([19, 6]),
    CrossSection.circle(9, 48).translate([-7, 18]),
    CrossSection.circle(9, 48).translate([7, 18]),
  ]);
  let bar = sideways(prof, w, 1.6);
  for (let i = 0; i < 5; i++) {
    const x = -48 + i * 24;
    const r = [3.2, 3.2, 4.2, 4.2, 5.4][i];
    bar = bar.subtract(cylY(r, 60).translate([x, 0, 17]))
      .subtract(Manifold.hull([
        Manifold.cube([r * 1.15, 60, 2], true).translate([x, 0, 17]),
        Manifold.cube([r * 1.15, 60, 2], true).translate([x, 0, 23]),
        Manifold.cube([r * 3.4, 60, 2], true).translate([x, 0, 29.5]),
      ]));
  }
  await save("cables", bar.trimByPlane([0, 0, 1], 3.2));
  await save("cables-accent", slab(w + 6, 50, 3.2, 9, 0.7));
}

// ------------------------------------------------------------------ pencup
{
  const H = 104;
  const shell = Manifold.cylinder(H, 41, 41, 144).subtract(Manifold.cylinder(H, 37.6, 37.6, 120).translate([0, 0, 3]));
  const cells: Solid[] = [];
  const n = 16;
  for (let row = 0; row < 6; row++)
    for (let i = 0; i < n; i++) {
      const a = ((i + (row % 2) / 2) / n) * 360;
      const u = row / 5;
      const r = 8.1 - 2.6 * u;
      cells.push(Manifold.cylinder(14, r, r, 6).rotate([0, 90, 0]).rotate([0, 0, a]).translate([
        35.5 * Math.cos((a * Math.PI) / 180), 35.5 * Math.sin((a * Math.PI) / 180), 17.5 + row * 14,
      ]));
    }
  await save("pencup", shell.subtract(Manifold.union(cells)));
  await save("pencup-accent", Manifold.cylinder(H - 5, 37.3, 37.3, 120).subtract(Manifold.cylinder(H, 35.4, 35.4, 120).translate([0, 0, 1.8])).translate([0, 0, 3.05]));
}

// ------------------------------------------------------------------- phone
{
  const prof = CrossSection.union([
    stroke([[-32, 30], [-37, 21], [-17, 10], [30, 102]], 7),
    stroke([[-17, 10], [-28, 3.5], [46, 3.5], [20, 82]], 7),
  ]);
  let body = sideways(prof, 78, 1.4);
  body = body.subtract(slab(16, 60, 30, 7.9, 0.2).rotate([0, 0, 0]).translate([0, -30, 6]));
  const win = rrect(44, 34, 12).extrude(80, 0, 0, [1, 1], true).rotate([63, 0, 0]).translate([0, 12, 66]);
  body = body.subtract(win);
  await save("phone", flatBelow(body, 0));
}

// -------------------------------------------------------------------- hook
{
  const plate = slab(44, 84, 7, 12, 1.4).rotate([90, 0, 0]).translate([0, 0, 42]);
  const pts: V2[] = [[-3, 34]];
  for (let a = 200; a <= 372; a += 8) pts.push([-27 - 19 * Math.cos((a * Math.PI) / 180) * -1, 26 + 19 * Math.sin((a * Math.PI) / 180)]);
  const curve: V2[] = [];
  for (let a = 0; a <= 180; a += 8) curve.push([-25 + 21 * Math.cos((a * Math.PI) / 180), 24 - 17 * Math.sin((a * Math.PI) / 180)]);
  const j = stroke([[-4, 40], ...curve, [-46, 34], [-49, 41]], 11, 36);
  const arm = sideways(j, 20, 3);
  const top = sideways(stroke([[-4, 66], [-16, 68], [-20, 73]], 9, 32), 18, 2.6);
  const screw = (z: number) => cylY(2.4, 40, 32).translate([0, 0, z])
    .add(Manifold.cylinder(3.4, 5, 2.4, 40).rotate([-90, 0, 0]).translate([0, -7.05, z]));
  const body = Manifold.union([plate, arm, top]).subtract(screw(54)).subtract(screw(76).translate([0, 0, 2]));
  const b = body.boundingBox();
  await save("hook", body.translate([0, 0, -b.min[2]]));
}

// ----------------------------------------------------------------- bracket
{
  const leg = slab(46, 62, 6, 6, 0.9);
  const up = slab(46, 62, 6, 6, 0.9).rotate([90, 0, 0]);
  let body = Manifold.union([leg, up.translate([0, -25, 31])]);
  const gusset = new CrossSection([[[0, 0], [46, 0], [38, 7], [7, 38], [0, 46]]]);
  for (const x of [-20, 16]) body = body.add(gusset.extrude(4).rotate([90, 0, 90]).translate([x, -26, 5]));
  const hole = Manifold.cylinder(20, 2.6, 2.6, 36, true).add(Manifold.cylinder(3, 2.6, 5.4, 36).translate([0, 0, 3.05]));
  for (const x of [-9, 9]) {
    body = body.subtract(hole.translate([x, 18, 0]));
    body = body.subtract(hole.rotate([-90, 0, 0]).translate([x, -31, 46]));
  }
  body = body.subtract(hole.translate([0, -4, 0])).subtract(hole.rotate([-90, 0, 0]).translate([0, -31, 22]));
  await save("bracket", body.translate([0, 0, 0]));
}

// -------------------------------------------------------------------- knob
{
  const R = 21;
  const grip = radial((th, z) => (R - 1.6 * Math.max(0, Math.cos(14 * th)) ** 2) * (z > 20 ? 1 - ((z - 20) / 6) ** 2 * 0.13 : 1), 26, 224, 13);
  const skirt = Manifold.cylinder(4, 25, 23.6, 128);
  const shaft = Manifold.cylinder(17, 3.05, 3.05, 48).subtract(Manifold.cube([10, 10, 20]).translate([-5, 1.55, 0]));
  const pocket = Manifold.cylinder(13, 17.5, 17.5, 72).subtract(Manifold.cylinder(13, 6.4, 6.4, 48))
    .subtract(Manifold.union([0, 60, 120].map((a) => Manifold.cube([40, 1.8, 13], true).translate([0, 0, 6.5]).rotate([0, 0, a]))));
  const mark = Manifold.hull([
    Manifold.cylinder(5, 1.7, 1.7, 28).translate([0, 5, 22.4]),
    Manifold.cylinder(5, 1.7, 1.7, 28).translate([0, 16.4, 22.4]),
  ]);
  const pocketed = grip.add(skirt).subtract(shaft).subtract(pocket);
  await save("knob", pocketed.subtract(mark), 0.02);
  await save("knob-accent", mark.trimByPlane([0, 0, -1], -26.7));
}

// ----------------------------------------------------------------- adapter
{
  const outer: V2[] = [[0, 0], [17.2, 0]];
  for (let i = 0; i < 4; i++) outer.push([18.6, 3 + i * 7], [17, 10 + i * 7 - 0.6], [17, 10 + i * 7]);
  outer.push([17, 34], [23, 36.5], [24, 38], [24, 45], [23, 46.5], [13.6, 52]);
  for (let i = 0; i < 4; i++) outer.push([14.6, 55 + i * 6.5], [13.1, 61 + i * 6.5 - 0.4], [13.1, 61 + i * 6.5]);
  outer.push([12.6, 84], [0, 84]);
  const inner: V2[] = [[0, -1], [14, -1], [14, 36], [10, 50], [10, 85], [0, 85]];
  const nut = Manifold.cylinder(8.6, 27, 27, 6).translate([0, 0, 37]);
  const body = new CrossSection([outer]).revolve(96).add(nut.intersect(new CrossSection([[[0, 36], [25.4, 36], [27.5, 38.5], [27.5, 44], [25.4, 46.5], [0, 46.5]]]).revolve(96)));
  await save("adapter", body.subtract(new CrossSection([inner]).revolve(72)));
}

// ------------------------------------------------------------------- whale
{
  const body = (p: V3) => {
    const q: V3 = [p[0], Math.abs(p[1]), p[2]];
    let d = ellipsoid(p, [-10, 0, 22], [38, 27, 23]);
    d = smax(d, capsule(p, [12, 0, 22], [47, 0, 33], 15, 5.5), 16);
    d = smax(d, capsule(p, [45, 0, 32], [57, 0, 45], 5.6, 4), 8);
    d = smax(d, ellipsoid([q[0] - (q[1] - 9) * 0.35, q[1], q[2] - q[1] * 0.18], [58, 9, 46], [8.5, 14, 3.4]), 5);
    const f: V3 = [q[0] - (q[1] - 24) * 0.75, q[1], q[2] + (q[1] - 24) * 0.55];
    d = smax(d, ellipsoid(f, [-8, 30, 14], [9, 14, 3.4]), 5);
    d = smax(d, ellipsoid(p, [-16, 0, 45], [5, 5, 3]), 5);
    d = Math.min(d, -(1.9 - len3(p[0] + 16, p[1], (p[2] - 47) * 0.5)));
    return d;
  };
  const eye = (p: V3) => 2.5 - len3(p[0] + 36, Math.abs(p[1]) - 18.2, p[2] - 24);
  const min: V3 = [-54, -52, -4], max: V3 = [74, 52, 66];
  const full = flatBelow(level(body, min, max, 1.87), 3);
  const bellyZone = level((p) => Math.min(17.4 - p[2] - Math.max(0, p[0] - 6) ** 1.5 * 0.05 + 1.2 * Math.cos(p[0] * 0.12), 44 - Math.abs(p[0] + 10), 30 - Math.abs(p[1])), [-60.3, -40.2, -6.1], [50.4, 40.3, 30.2], 2.13);
  const eyes = level(eye, [-42, -24, 18], [-30, 24, 30], 0.6);
  const up = (s: Solid) => s.translate([0, 0, -3]);
  await save("whale", up(full.subtract(bellyZone).subtract(eyes)), 0.05);
  await save("whale-accent", up(full.intersect(bellyZone).add(eyes)), 0.05);
}

// -------------------------------------------------------------------- dino
{
  const f = (p: V3) => {
    const q: V3 = [p[0], Math.abs(p[1]), p[2]];
    let d = ellipsoid(p, [0, 0, 33], [27, 18.5, 18]);
    d = smax(d, capsule(p, [-18, 0, 38], [-35, 0, 68], 11, 7.5), 14);
    d = smax(d, ellipsoid(p, [-41, 0, 74], [13.5, 10, 9.5]), 7);
    d = smax(d, ellipsoid(p, [-50, 0, 71], [8, 7.6, 6.2]), 5);
    d = smax(d, capsule(p, [18, 0, 32], [42, 0, 18], 12.5, 7), 14);
    d = smax(d, capsule(p, [42, 0, 18], [66, 0, 14], 7, 2.4), 7);
    d = smax(d, capsule(q, [-13, 11, 26], [-14, 12, 3], 7.6, 7), 5);
    d = smax(d, capsule(q, [14, 11, 26], [15, 12, 3], 8.4, 7.6), 5);
    d = Math.max(d, 1.9 - len3(q[0] + 46, q[1] - 8.3, q[2] - 77.5));
    d = Math.min(d, -(0.95 - len3(q[0] + 57.3, q[1] - 2.6, q[2] - 73.6)));
    return d;
  };
  const body = flatBelow(level(f, [-66, -30, -8], [76, 30, 92], 1.9), 0);
  const spine: [number, number, number, number][] = [[-27, 77.5, 5.2, -38], [-23, 64, 6.4, -58], [-13, 53.5, 7.6, -28], [1, 51.5, 8.4, 0], [15, 47, 7.6, 20], [28, 38, 6.6, 34], [40, 27.5, 5.2, 28], [51, 21.5, 4, 14]];
  const plates = Manifold.union(spine.map(([x, z, r, a]) =>
    Manifold.hull([
      Manifold.sphere(1.3, 20).translate([0, 0, r * 1.35]),
      Manifold.sphere(1.9, 20).scale([r / 1.9, 1.15, 1]).translate([0, 0, -r * 0.55]),
    ]).rotate([0, a, 0]).translate([x, 0, z])));
  await save("dino", body.subtract(plates), 0.03);
  await save("dino-accent", plates);
}

// ---------------------------------------------------- one-click sample files
{
  const teeth = 20, m = 2.5;
  const pts: V2[] = [];
  const ro = (teeth * m) / 2 + m, ri = (teeth * m) / 2 - 1.25 * m;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const s = (Math.PI * 2) / teeth;
    for (const [k, r] of [[-0.31, ri], [-0.24, (ro + ri) / 2], [-0.12, ro], [0.12, ro], [0.24, (ro + ri) / 2], [0.31, ri]] as V2[])
      pts.push([r * Math.cos(a + s * k), r * Math.sin(a + s * k)]);
  }
  const rim = new CrossSection([pts]).extrude(14, 24, 16);
  const web = Manifold.cylinder(14, 18, 18, 72).subtract(Manifold.cylinder(14, 9.5, 9.5, 48));
  const cut = (z: number) => web.translate([0, 0, z]);
  const windows = Manifold.union([0, 1, 2, 3, 4].map((i) => Manifold.cylinder(30, 3, 3, 32, true).translate([13.7, 0, 0]).rotate([0, 0, i * 72])));
  const hub = Manifold.cylinder(20, 9.5, 9.5, 64);
  const bore = Manifold.cylinder(60, 4, 4, 48, true).add(Manifold.cube([3, 6, 60], true).translate([0, 3.2, 0]));
  await save("sample-gear", rim.subtract(cut(9.5)).subtract(cut(-9.5)).add(hub).subtract(windows).subtract(bore));

  // A deliberately damaged sensor case: thin walls, missing faces, one
  // duplicate and one flipped triangle. Shows the automatic repair.
  const box = slab(64, 42, 26, 6, 0.8).subtract(slab(62.6, 40.6, 40, 5.4, 0.3).translate([0, 0, 2]));
  const vents = Manifold.union([-18, -10, -2, 6].map((x) => Manifold.cube([3.4, 60, 10], true).translate([x, 0, 14])));
  const cased = box.subtract(vents).simplify(0.01);
  const mesh = cased.getMesh();
  const tris = [...mesh.triVerts];
  const keep: number[] = [];
  const drop = new Set([10, 11, 60, 140, 141]);
  for (let t = 0; t < tris.length / 3; t++) if (!drop.has(t)) keep.push(...tris.slice(t * 3, t * 3 + 3));
  [keep[90], keep[91]] = [keep[91], keep[90]];
  keep.push(keep[150], keep[151], keep[152]);
  const lines = ["# Modelly sample: a case with holes in its mesh", "o sensor_case"];
  const vp = mesh.vertProperties;
  for (let i = 0; i < vp.length; i += mesh.numProp) lines.push(`v ${vp[i].toFixed(4)} ${vp[i + 1].toFixed(4)} ${vp[i + 2].toFixed(4)}`);
  for (let i = 0; i < keep.length; i += 3) lines.push(`f ${keep[i] + 1} ${keep[i + 1] + 1} ${keep[i + 2] + 1}`);
  writeFileSync(new URL("sample-case.obj", OUT), lines.join("\n"));
  console.log("sample-case.obj", keep.length / 3, "tris");
}

// ------------------------------------------------------- the wider catalogue
for (const [name, build] of Object.entries({ ...household, ...workshop, ...characters, ...gifts, ...tools, ...more })) {
  if (!wanted(name)) continue;
  const { main, accent, tolerance } = build();
  const floor = Math.min(main.boundingBox().min[2], accent?.boundingBox().min[2] ?? Infinity);
  await save(name, main.translate([0, 0, -floor]), tolerance);
  if (accent) await save(`${name}-accent`, accent.translate([0, 0, -floor]), tolerance);
}
