/** Workshop tools and tool storage. */
import {
  all, circle, CrossSection, cube, cyl, cylX, cylY, lathe, Manifold, polar, poly, radial, rrect,
  sideways, slab, stroke, upright, type Models, type Shape, type Solid, type V2,
} from "../kit";

const hex = (acrossFlats: number, h: number) => Manifold.cylinder(h, acrossFlats / Math.sqrt(3), acrossFlats / Math.sqrt(3), 6);
const row = (n: number, gap: number) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * gap);
const wallScrews = (xs: number[], z: number, y = 0) =>
  all(xs.map((x) => cylY(2.3, 60, 28).translate([x, 0, z]).add(Manifold.cylinder(3, 4.8, 2.3, 32).rotate([-90, 0, 0]).translate([x, y, z]))));

function wrenchHead(af: number): Shape {
  const r = af * 1.05;
  return circle(r, [0, 0], 64).subtract(rrect(af + 0.3, af * 2.4, 1).translate([0, af * 1.2 - af * 0.52]).rotate(-15));
}

export const tools: Models = {
  bitholder: () => {
    const block = Manifold.hull([slab(108, 58, 8, 6, 1), slab(108, 40, 6, 6, 1).translate([0, 9, 28])]);
    const holes = all([-4, 8, 20].flatMap((y, j) => row(9, 11).map((x) => hex(6.6, 40).translate([x, y, 11 + j * 2]))));
    return { main: block.subtract(holes) };
  },
  drillstand: () => {
    const steps = all([[60, 0, 16], [40, 10, 32], [20, 20, 48]].map(([d, y, h]) => slab(126, d, h, 5, 1).translate([0, y, 0])));
    const sizes = [[10, 9, 8.5, 8, 7.5, 7, 6.5], [6, 5.5, 5, 4.8, 4.5, 4.2, 4], [3.5, 3.3, 3, 2.5, 2, 1.8, 1.5]];
    const holes = all(sizes.flatMap((r, j) => r.map((d, i) => cyl(d / 2 + 0.3, 60, [(i - 3) * 16.5, [-20, 0, 20][j], [4, 12, 24][j]], 28))));
    return { main: steps.subtract(holes) };
  },
  screwdriverrack: () => {
    const plate = slab(196, 40, 6, 8, 1.2).rotate([90, 0, 0]).translate([0, 0, 20]);
    const shelf = slab(196, 44, 7, 9, 1.2).translate([0, -20, 8]);
    const brace = all([-94, 94].map((x) => poly([[0, 0], [-36, 9], [0, 34]]).extrude(5).rotate([90, 0, 90]).translate([x - 2.5, -4, 4]).trimByPlane([0, 0, 1], 0)));
    const holes = all(row(7, 25).map((x, i) => cyl([9, 9, 7, 7, 5, 5, 4][i] / 2 + 1, 40, [x, -24, -5], 32)));
    return { main: all([plate, shelf, brace]).subtract(holes).subtract(wallScrews([-75, 75], 30, -6.02)) };
  },
  hexkeys: () => {
    const bar = sideways(poly([[-13, 0], [13, 0], [13, 30], [-13, 20]]), 112, 1.4);
    const holes = all([1.5, 2, 2.5, 3, 4, 5, 6, 8].map((af, i) => hex(af + 0.4, 60).translate([-46 + i * 11 + i * i * 0.28, 0, 4])));
    return { main: bar.subtract(holes) };
  },
  square: () => {
    const tri = poly([[0, 0], [112, 0], [0, 112]]).offset(-3, "Round").offset(3, "Round");
    const inner = poly([[17, 17], [68, 17], [17, 68]]).offset(-4, "Round").offset(4, "Round");
    const ticks = all(Array.from({ length: 19 }, (_, i) => cube([0.8, i % 2 ? 5 : 9, 2], [10 + i * 5, i % 2 ? 2.5 : 4.5, 5]).add(cube([i % 2 ? 5 : 9, 0.8, 2], [i % 2 ? 2.5 : 4.5, 10 + i * 5, 5]))));
    const fence = slab(9, 112, 16, 2, 0.8).translate([-4, 56, -5]);
    return { main: tri.subtract(inner).extrude(5).subtract(ticks).add(fence) };
  },
  wrench: () => {
    const shape = CrossSection.union([wrenchHead(13).translate([0, 62]), wrenchHead(17).rotate(180).translate([0, -60]), stroke([[0, -46], [0, 50]], 14, 32)]);
    const groove = stroke([[0, -26], [0, 34]], 6, 24).extrude(5);
    return { main: shape.extrude(7).subtract(groove.translate([0, 0, 5.8])).subtract(groove.translate([0, 0, -3.8])) };
  },
  gclamp: () => {
    const frame = upright(CrossSection.union([
      stroke([[-30, 92], [26, 92], [34, 84], [34, 20], [26, 12], [-30, 12]], 15, 32), circle(12, [-30, 12]), rrect(22, 15, 3).translate([-30, 90]),
    ]), 20, -10).subtract(cyl(6.2, 60, [-30, 0, -10], 40));
    const screw = all([
      lathe([[0, -34], [5.5, -34], ...Array.from({ length: 30 }, (_, i) => [i % 2 ? 4.7 : 5.7, -30 + i * 2.6] as V2), [5, 50], [0, 50]], 48),
      cyl(10, 7, [0, 0, 47], 56), radial((th) => 11 + 1.8 * Math.cos(6 * th), 13, 96, 1, -44),
    ]).translate([-30, 0, 20]);
    return { main: frame, accent: screw };
  },
  mallet: () => {
    const head = lathe([[0, 0], [23, 0], [26, 3], [26, 16], [22, 22], [22, 62], [26, 68], [26, 81], [23, 84], [0, 84]], 96).rotate([0, 90, 0]).translate([-42, 0, 150]);
    const grip = lathe([[0, 0], [13, 0], [15, 3], [14, 20], [11.5, 40], [13.5, 66], [10, 92], [10, 158], [0, 158]], 64);
    return { main: grip, accent: head.subtract(grip) };
  },
  sandingblock: () => {
    const foot = slab(118, 66, 10, 5, 1);
    const grip = Manifold.hull([cylX(12, 80, [0, 0, 34], 56), cylX(7, 104, [0, 0, 30], 48)]);
    const neck = Manifold.hull([slab(92, 20, 2, 6, 0.4).translate([0, 0, 8]), slab(76, 12, 2, 5, 0.4).translate([0, 0, 27])]);
    const slots = all([-29, 29].map((y) => cube([200, 1.6, 5], [0, y, 5]).rotate([y > 0 ? 24 : -24, 0, 0])));
    return { main: all([foot, neck, grip]).subtract(slots.trimByPlane([0, 0, 1], 2)) };
  },
  drillguide: () => {
    const block = slab(120, 34, 30, 5, 1.2).subtract(cylX(30, 200, [0, 0, -26], 4).rotate([0, 0, 0]));
    const holes = all([3, 4, 5, 6, 8, 10].map((d, i) => cyl(d / 2 + 0.15, 90, [-48 + i * 18.6 + i * 0.4, 0, -20], 40)));
    const marks = all(row(6, 19).map((x) => cube([1, 12, 4], [x - 0.6, -17, 24])));
    return { main: block.subtract(holes).subtract(marks) };
  },
  centerfinder: () => {
    const body = CrossSection.union([stroke([[0, 0], [-46, 46]], 15, 28), stroke([[0, 0], [46, 46]], 15, 28), stroke([[0, 0], [0, 88]], 15, 28)]);
    const line = cube([1.2, 74, 3], [0, 50, 5]);
    const slot = rrect(3.4, 62, 1.6).translate([5.7, 47]).extrude(20).translate([0, 0, -5]);
    const pegs = all([[-42, 42], [42, 42]].map(([x, y]) => cyl(5, 18, [x, y, 0], 40)));
    return { main: body.extrude(5).add(pegs).subtract(line).subtract(slot.intersect(cube([1, 1, 1], [0, 0, -99]))) };
  },
  radiusgauge: () => {
    const leaf = (r: number, i: number): Solid => {
      const plate = rrect(34, 62, 3).translate([0, 31]).subtract(circle(r, [-17, 62], 72)).subtract(rrect(9, 30, 4).translate([0, 18]));
      const dome = circle(r, [17 - r, 62 - r], 72).add(poly([[17 - r, 50 - r], [17, 50 - r], [17, 62 - r], [17 - r, 62 - r]]));
      return plate.subtract(poly([[17 - r, 62 - r], [18, 62 - r], [18, 63], [17 - r, 63]])).add(dome).extrude(3).translate([(i % 3) * 40 - 40, i < 3 ? -66 : 4, 0]);
    };
    return { main: all([5, 8, 10, 12, 15, 16].map(leaf)) };
  },
  screwtray: () => {
    const pocket = (x: number, y: number) => Manifold.cylinder(40, 24, 29, 6).translate([x, y, 3]);
    const at: V2[] = [[0, 0], ...[30, 90, 150, 210, 270, 330].map((a) => polar(46, a))];
    const outer = CrossSection.union(at.map(([x, y]) => CrossSection.circle(28.6, 6).translate([x, y]))).offset(2, "Round");
    return { main: outer.extrude(22).subtract(all(at.map(([x, y]) => pocket(x, y)))) };
  },
  batterybox: () => {
    const box = slab(112, 66, 34, 6, 1.2);
    const aa = [-10, 8].flatMap((y) => row(6, 17).map((x) => cyl(7.4, 60, [x, y - 10, 3], 40)));
    const aaa = row(8, 13).map((x) => cyl(5.6, 60, [x, 21, 3], 36));
    return { main: box.subtract(all([...aa, ...aaa])) };
  },
  pegboard: () => {
    const hook = (reach: number, tip: number) => {
      const s = CrossSection.union([stroke([[0, 6], [0, 44]], 6, 24), stroke([[0, 10], [-reach, 6], [-reach - 6, tip]], 6, 24), stroke([[0, 40], [9, 40], [11, 47]], 5, 24), stroke([[0, 14], [8, 14]], 5, 24)]);
      return s.extrude(6);
    };
    return { main: all([hook(20, 14).translate([-46, 0, 0]), hook(34, 16).translate([4, 0, 0]), hook(50, 20).translate([72, 0, 0]), hook(20, 14).translate([-46, -56, 0]), hook(34, 16).translate([4, -56, 0]), hook(50, 20).translate([72, -56, 0])]) };
  },
  scraper: () => {
    const outline = CrossSection.hull([rrect(84, 4, 1).translate([0, 2]), rrect(26, 6, 2).translate([0, 52])]).add(CrossSection.hull([rrect(24, 6, 2.5).translate([0, 50]), rrect(30, 9, 4).translate([0, 128])]));
    const bevel = poly([[-1, 1.3], [26, 6.5], [26, 30], [-1, 30]]).extrude(200).rotate([90, 0, 90]).translate([-100, 0, 0]);
    return { main: outline.extrude(6.5).subtract(bevel).subtract(cyl(4, 30, [0, 120, -5], 40)) };
  },
  plumbbob: () => ({
    main: lathe([[0, 0], [1.4, 1], [15, 44], [17, 50], [17, 74], [14, 80], [7, 83], [7, 94], [6, 95], [0, 95]], 72).subtract(cylX(2, 40, [0, 0, 88], 28)),
  }),
};
