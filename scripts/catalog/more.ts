/** The second wave: a few more of everything. */
import {
  all, around, ball, capsule, circle, CrossSection, cube, cyl, cylX, cylY, ellipsoid, faceted, flatBelow, heart, lathe, level, Manifold,
  polar, poly, radial, rrect, sideways, slab, smax, star, stroke, upright, type Models, type Shape, type Solid, type V2, type V3,
} from "../kit";

const T = 0.05;
const sculpt = (f: (p: V3, q: V3) => number, min: V3, max: V3, edge = 2) =>
  flatBelow(level((p) => f(p, [Math.abs(p[0]), p[1], p[2]]), min, max, edge), 0);
const pair = (r: number, [x, y, z]: V3) => [ball(r, [x, y, z]), ball(r, [-x, y, z])];
const cutter = (shape: Shape): Solid =>
  shape.offset(1.3, "Round").subtract(shape).extrude(17).add(shape.offset(5, "Round").subtract(shape).extrude(2.6));
const rotSquares = CrossSection.union([poly([polar(34, 90), polar(34, 210), polar(34, 330)]), poly([polar(34, 270), polar(34, 30), polar(34, 150)])]);

export const more: Models = {
  // ------------------------------------------------------------------ home
  twistvase: () => {
    const shape = CrossSection.circle(40, 6).offset(-6, "Round").offset(6, "Round", 2, 24);
    return { main: shape.extrude(150, 60, 95, [0.78, 0.78]).subtract(shape.offset(-3.4, "Round").extrude(150, 60, 95, [0.76, 0.76]).translate([0, 0, 3.4])), tolerance: 0.03 };
  },
  shelflet: () => {
    const plate = slab(150, 70, 6, 10, 1.2).rotate([90, 0, 0]).translate([0, 0, 35]);
    const top = slab(150, 84, 7, 10, 1.2).translate([0, -39, 0]);
    const lip = slab(150, 8, 16, 4, 1.2).translate([0, -77, 0]);
    const holes = all([-56, 56].map((x) => cylY(2.4, 60, 28).translate([x, 0, 50])));
    return { main: all([plate, top, lip]).subtract(holes) };
  },
  incense: () => {
    const leaf = CrossSection.hull([circle(20, [-40, 0]), circle(3, [96, 0])]);
    const at = (i: number, z: number, h: number) => leaf.offset(-i, "Round").extrude(h).translate([0, 0, z]);
    const post = lathe([[0, 2], [9, 2], [7, 14], [0, 15]], 48).translate([-42, 0, 0]);
    return { main: all([at(2, 0, 2), at(0, 2, 10)]).subtract(at(2.6, 3.4, 30)).add(post).subtract(cyl(1.5, 30, [0, 0, 0], 20).rotate([0, 16, 0]).translate([-44, 0, 5])) };
  },
  remotes: () => {
    const body = Manifold.hull([slab(150, 84, 6, 10, 1.4), slab(150, 30, 6, 10, 1.4).translate([0, 27, 78])]);
    const pocket = (x: number, y: number, z: number) => slab(42, 20, 140, 5, 0.4).rotate([-14, 0, 0]).translate([x, y, z]);
    return { main: body.subtract(all([-49, 0, 49].flatMap((x) => [pocket(x, -14, 5), pocket(x, 12, 14)]))) };
  },

  // --------------------------------------------------------------- kitchen
  sponge: () => {
    const box = slab(112, 56, 40, 12, 1.6).subtract(slab(106.4, 50.4, 60, 9.4, 0.3).translate([0, 0, 4]));
    const slots = all([-3, -2, -1, 0, 1, 2, 3].map((i) => slab(5, 90, 24, 2.4, 0.1).translate([i * 13, 0, 12])));
    const ribs = all([-2, -1, 0, 1, 2].map((i) => cube([4, 52, 4], [i * 18, 0, 5])));
    return { main: box.subtract(slots).add(ribs).subtract(around(2, cyl(4, 20, [27, 0, -5], 28))) };
  },
  cutterdavid: () => ({ main: cutter(rotSquares.offset(-0.6, "Round").offset(0.6, "Round")) }),
  cutterflower: () => ({ main: cutter(CrossSection.union(Array.from({ length: 6 }, (_, i) => circle(13, polar(21, i * 60)))).add(circle(20)).offset(-1.5, "Round").offset(1.5, "Round")) }),
  pastameter: () => {
    const outline = CrossSection.hull([circle(16, [-62, 0]), circle(27, [52, 0], 72)]);
    const holes = CrossSection.union([circle(8.5, [-61, 0]), circle(12, [-32, 0]), circle(14.7, [4, 0]), circle(17, [47, 0])]);
    return { main: outline.offset(-0.8, "Round").extrude(5).add(outline.extrude(3.6).translate([0, 0, 0.7])).subtract(holes.extrude(20).translate([0, 0, -5])) };
  },
  chopsticks: () => {
    const wave = sideways(CrossSection.union([stroke(Array.from({ length: 25 }, (_, i) => [-24 + i * 2, 7 + 3.6 * Math.cos((i / 24) * Math.PI * 4)] as V2), 6, 24)]), 20, 1.6);
    const foot = slab(20, 52, 7, 5, 1);
    return { main: all([-52, -17.5, 17.5, 52].map((x) => all([wave, foot]).translate([x, 0, 0]))) };
  },

  // ---------------------------------------------------------------- garden
  hosehook: () => {
    const plate = slab(80, 130, 9, 14, 1.6).rotate([90, 0, 0]).translate([0, 0, 65]);
    const saddle = upright(circle(56, [0, 20], 96).subtract(circle(46, [0, 20], 96)).subtract(poly([[-90, 34], [90, 34], [90, -90], [-90, -90]])), 76, -80);
    const lip = upright(circle(66, [0, 20], 96).subtract(circle(46, [0, 20], 96)).subtract(poly([[-90, 34], [90, 34], [90, -90], [-90, -90]])), 8, -84);
    return { main: all([plate, saddle, lip]).subtract(all([[0, 112], [-26, 14], [26, 14]].map(([x, z]) => cylY(2.6, 60, 28).translate([x, 0, z])))) };
  },
  potfeet: () => {
    const foot = Manifold.hull([slab(24, 46, 4, 8, 1), slab(18, 26, 4, 6, 1).translate([0, 8, 16])]).add(slab(18, 8, 14, 3, 1).translate([0, 19, 14]));
    return { main: all([-48, -16, 16, 48].map((x) => foot.translate([x, 0, 0]))) };
  },
  trellis: () => {
    const rails = [-1, 0, 1].map((s) => stroke([[0, 0], [s * 6, 60], [s * 42, 190]], 5.6, 24));
    const rungs = [[66, 14], [96, 30], [126, 48], [156, 64]].map(([y, w]) => stroke([[-w / 2 - 6, y], [w / 2 + 6, y]], 5, 24));
    return { main: CrossSection.union([...rails, ...rungs, poly([[-5, 20], [5, 20], [0, -34]])]).extrude(5) };
  },

  // ------------------------------------------------------------------ desk
  usbholder: () => {
    const block = sideways(poly([[-26, 0], [26, 0], [26, 32], [-26, 18]]), 120, 1.6);
    const usb = all(Array.from({ length: 6 }, (_, i) => cube([12.6, 5, 30], [-47 + i * 16, 10, 24])));
    const sd = all(Array.from({ length: 6 }, (_, i) => cube([2.8, 24.6, 30], [-49 + i * 8, -8, 20])));
    const micro = all(Array.from({ length: 5 }, (_, i) => cube([11.6, 1.4, 20], [i * 0 + 8 + (i % 3) * 16, i < 3 ? -4 : -14, 22])));
    return { main: block.subtract(all([usb, sd, micro])) };
  },
  cablespool: () => {
    const half = lathe([[0, 0], [30, 0], [32, 2], [32, 3.6], [12, 6], [12, 20], [32, 22.4], [32, 24], [30, 26], [0, 26]], 96);
    const notch = all([0, 180].map((a) => cube([5, 8, 60], [30, 0, 13]).rotate([0, 0, a])));
    return { main: half.subtract(notch).subtract(cyl(7, 60, [0, 0, -5], 48)) };
  },
  letters: () => {
    const wave = (h: number, y: number) => upright(poly([[-88, 0], [88, 0], ...Array.from({ length: 41 }, (_, i) => [88 - i * 4.4, h + 9 * Math.sin(i / 6.4)] as V2)]), 4.4, y);
    return { main: all([slab(176, 92, 6, 8, 1.2), wave(48, -42), wave(70, -14), wave(92, 14), wave(114, 40)]) };
  },
  clips: () => {
    const dish = lathe([[0, 0], [36, 0], [44, 6], [47, 26], [45.6, 27], [44, 26], [41, 9], [34, 4], [0, 4]], 120);
    const post = lathe([[0, 3], [16, 3], [9, 20], [9, 34], [18, 44], [16, 50], [0, 52]], 72);
    return { main: dish, accent: post.trimByPlane([0, 0, 1], 4.02) };
  },

  // ----------------------------------------------------------------- parts
  tubetee: () => {
    const socket = (r: number) => all([cylX(r, 74, [0, 0, 16], 64), cylY(r, 37, 64).translate([0, -18.5, 16])]);
    return { main: socket(14.6).subtract(all([cylX(10.15, 26, [26, 0, 16], 56), cylX(10.15, 26, [-26, 0, 16], 56), cylY(10.15, 26, 56).translate([0, -26, 16])])) };
  },
  tubeelbow: () => {
    const outer = all([cylX(14.6, 38, [19, 0, 16], 64), cylY(14.6, 38, 64).translate([0, -19, 16]), ball(14.6, [0, 0, 16], 64)]);
    return { main: outer.subtract(all([cylX(10.15, 26, [26, 0, 16], 56), cylY(10.15, 26, 56).translate([0, -26, 16])])).subtract(all([cyl(2, 40, [26, 0, 16], 24), cyl(2, 40, [0, -26, 16], 24)])) };
  },
  coupler: () => {
    const body = lathe([[0, 0], [14, 0], [15, 1], [15, 33], [14, 34], [0, 34]], 80);
    const slits = all([12, 17, 22].map((z, i) => cube([34.3, 34.1, 1.43], [0.11, 9.27, z]).rotate([0, 0, i * 120])));
    const screws = all([6, 28].map((z) => cylX(1.7, 40, [20, 0, z], 24)));
    return { main: body.subtract(cyl(2.6, 17, [0, 0, -0.1], 40)).subtract(cyl(4.1, 20, [0, 0, 16.8], 48)).subtract(slits.subtract(cyl(8.13, 99, [0, 0, -9], 50))).subtract(screws) };
  },
  ventgrille: () => {
    const frame = slab(130, 130, 5, 10, 1.4).subtract(slab(106, 106, 20, 6, 0.2).translate([0, 0, -5]));
    const blades = all([-3, -2, -1, 0, 1, 2, 3].map((i) => cube([112, 12, 2.2]).rotate([-42, 0, 0]).translate([0, i * 15, 4.6])));
    const sleeve = rrect(110, 110, 7).subtract(rrect(105.4, 105.4, 5)).extrude(16);
    return { main: all([frame, blades.intersect(slab(110, 110, 30, 7, 0.2)), sleeve]).subtract(all([-59, 59].flatMap((x) => [-59, 59].map((y) => cyl(1.9, 30, [x, y, -5], 24))))) };
  },
  bearing: () => {
    const inner = lathe([[9, 0], [15, 0], [15, 5], [17.5, 9], [15, 13], [15, 18], [9, 18]], 96);
    const n = 9;
    const ballAt = 22.4;
    const outer = lathe([[29.6, 0], [38, 0], [39, 1], [39, 17], [38, 18], [29.6, 18], [29.6, 13], [27.2, 9], [29.6, 5]], 96);
    const rollers = around(n, lathe([[0, 0.4], [5.6, 0.4], [6.7, 1.6], [6.7, 5], [4.3, 9], [6.7, 13], [6.7, 16.4], [5.6, 17.6], [0, 17.6]], 40).translate([ballAt, 0, 0]));
    return { main: all([inner, outer]), accent: rollers };
  },

  // ----------------------------------------------------------------- games
  train: () => {
    const boiler = cylY(13, 46, 64).translate([0, -16, 27]);
    const front = Manifold.hull([cube([26, 2, 8], [0, -43, 12]), cube([12, 2, 4], [0, -51, 8])]);
    const cab = slab(34, 32, 38, 3, 1).translate([0, 22, 12]);
    const windows = all([cube([60, 14, 13], [0, 22, 38]), cube([18, 60, 13], [0, 30, 38])]);
    const deck = slab(32, 88, 8, 3, 1).translate([0, -4, 10]);
    const wheels = all([-30, -10, 14, 30].flatMap((y, i) => [-1, 1].map((s) => cylX(i > 1 ? 10 : 8, 6, [s * 17, y, i > 1 ? 10 : 8], 48))));
    const chimney = lathe([[0, 36], [4.4, 36], [4.4, 46], [8, 54], [7, 56], [0, 56]], 48).translate([0, -28, 0]);
    const roof = slab(40, 40, 5, 4, 1.4).translate([0, 22, 49.4]);
    const trim = all([wheels, chimney, roof]);
    return { main: all([boiler, front, cab, deck]).subtract(windows).subtract(trim), accent: trim };
  },
  plane: () => {
    const hull = lathe([[0, 0], [6, 1], [11, 8], [13, 22], [12, 54], [6, 88], [3, 98], [0, 99]], 72).rotate([-90, 0, 0]).translate([0, -44, 18]);
    const wing = slab(132, 24, 5, 11, 1.4).translate([0, -8, 14]);
    const tail = slab(50, 15, 4.4, 7, 1).translate([0, 44, 17]);
    const fin = sideways(poly([[32, 20], [54, 20], [54, 44], [46, 44]]).offset(1, "Round"), 4.4, 0.8);
    const prop = all([cylY(4.4, 8, 40).translate([0, -47, 18]), slab(46, 8, 3, 3.6, 0.6).rotate([90, 0, 0]).rotate([0, 28, 0]).translate([0, -46.5, 18])]);
    const cockpit = Manifold.sphere(1, 48).scale([7, 13, 9]).translate([0, -14, 28]);
    const feet = all([-15, 15].map((x) => cylX(6, 5, [x, -14, 6], 40).add(cube([4, 7, 12], [x, -14, 10]))));
    const light = all([wing, tail, fin, prop, cockpit]);
    return { main: all([hull, feet]).subtract(light), accent: light };
  },
  boat: () => {
    const outline = CrossSection.hull([rrect(36, 50, 8).translate([0, 24]), circle(2, [0, -52])]);
    const hull = Manifold.hull([outline.scale([0.66, 0.78]).extrude(1), outline.extrude(1).translate([0, 0, 21])]);
    const deck = outline.offset(-3, "Round").extrude(20).translate([0, 0, 17]);
    const cabin = slab(22, 26, 20, 4, 1.4).translate([0, 24, 15]).subtract(cube([60, 14, 8], [0, 24, 28]).intersect(cube([60, 60, 60], [0, 0, 28]).subtract(cube([18, 60, 60], [0, 0, 28]))));
    const funnel = cyl(5.4, 26, [0, 26, 34], 40).subtract(cyl(3, 10, [0, 26, 54], 32));
    const top = all([cabin, funnel]);
    return { main: hull.subtract(deck).subtract(top), accent: top };
  },
  yoyo: () => {
    const side = lathe([[0, 0], [22, 0], [27, 4], [28, 11], [25, 15], [6, 17.4], [6, 19.4], [0, 19.4]], 96);
    const inlay = star(5, 16, 7).extrude(2);
    const body = side.add(side.mirror([0, 0, 1]).translate([0, 0, 38.6]));
    return { main: body.subtract(inlay).subtract(inlay.translate([0, 0, 36.6])), accent: inlay.add(inlay.translate([0, 0, 36.6])) };
  },
  domino: () => {
    const spots: V2[][] = [[], [[0, 0]], [[-5, -5], [5, 5]], [[-5, -5], [0, 0], [5, 5]], [[-5, -5], [5, 5], [-5, 5], [5, -5]], [[-5, -5], [5, 5], [-5, 5], [5, -5], [0, 0]], [[-5, -6], [-5, 0], [-5, 6], [5, -6], [5, 0], [5, 6]]];
    const pips: Solid[] = [], tiles: Solid[] = [];
    [[6, 4], [5, 2], [3, 1], [4, 5], [2, 6], [1, 4], [6, 6], [3, 5]].forEach(([a, b], i) => {
      const x = (i % 4) * 29 - 43.5, y = i < 4 ? -27 : 27;
      tiles.push(slab(24, 48, 7, 3.4, 1).translate([x, y, 0]));
      for (const [n, s] of [[a, 12], [b, -12]] as V2[]) for (const [u, v] of spots[n]) pips.push(cyl(2.3, 1.4, [x + u, y + s + v, 5.8], 24));
      pips.push(cube([16, 1.4, 1.4], [x, y, 6.5]));
    });
    return { main: all(tiles).subtract(all(pips)), accent: all(pips) };
  },

  // ----------------------------------------------------------------- minis
  bear: () => {
    const body = sculpt((p, q) => {
      let d = ellipsoid(p, [0, 4, 25], [22, 19, 26]);
      d = smax(d, ellipsoid(p, [0, 0, 60], [19.5, 17, 17]), 6);
      d = smax(d, ellipsoid(q, [14.5, 1, 74], [7, 4.6, 7]), 3);
      d = smax(d, ellipsoid(p, [0, -14.5, 55.5], [8.4, 7, 6.4]), 3);
      d = smax(d, capsule(q, [17, -2, 38], [22, -13, 24], 6.4, 6), 4);
      return smax(d, capsule(q, [11, -6, 9], [16, -22, 8.4], 8.4, 8.2), 4);
    }, [-37, -39, -7], [39, 31, 93]);
    const light = all([...pair(2.3, [7.4, -14.8, 63.4]), ball(2.8, [0, -21, 58]), ...pair(5, [16.6, -28.4, 8.6]).map((s) => s)]);
    return { main: body.subtract(light), accent: light.trimByPlane([0, -1, 0], -99).trimByPlane([0, 1, 0], -31.6), tolerance: T };
  },
  duck: () => {
    const body = sculpt((p, q) => {
      let d = ellipsoid(p, [0, 4, 19], [23, 31, 20]);
      d = smax(d, ellipsoid(p, [0, 34, 27], [10, 9, 6]), 9);
      d = smax(d, ellipsoid(p, [0, -13, 47], [16.5, 16.5, 16]), 6);
      return smax(d, ellipsoid(q, [22, 7, 22], [4.6, 16, 10]), 3);
    }, [-37, -39, -7], [39, 53, 73]);
    const face = all([
      Manifold.hull([Manifold.sphere(1, 40).scale([8, 5, 3.4]).translate([0, -28, 43]), Manifold.sphere(1, 40).scale([6.4, 5, 2.2]).translate([0, -35, 42])]), ...pair(2.4, [8, -26, 52]),
    ]);
    return { main: body.subtract(face), accent: face, tolerance: T };
  },
  snail: () => {
    const shell = Manifold.union(Array.from({ length: 34 }, (_, i) => {
      const a = i * 21, r = 21 * (1 - i / 40), c = polar(r * 0.98, a - 60), k = 12.5 * (1 - i / 46);
      return Manifold.sphere(k, 32).scale([1.12, 1, 1]).translate([0, c[0] + 10, c[1] + 34]);
    }));
    const body = sculpt((p, q) => {
      let d = capsule(p, [0, -22, 7], [0, 36, 5], 9.5, 6);
      d = smax(d, capsule(p, [0, 36, 5], [0, 54, 3], 6, 2.4), 3);
      d = smax(d, capsule(p, [0, -22, 8], [0, -32, 27], 9, 9.4), 6);
      return smax(d, capsule(q, [4, -34, 33], [8, -39, 48], 2.8, 3.4), 2);
    }, [-23, -53, -7], [25, 65, 59], 1.7);
    return { main: body.subtract(shell), accent: shell.trimByPlane([0, 0, 1], 4), tolerance: T };
  },
  robot: () => {
    const legs = all([-11, 11].map((x) => slab(14, 22, 18, 3, 1).translate([x, -2, 0])));
    const torso = slab(44, 28, 34, 5, 1.6).translate([0, 0, 16]);
    const head = slab(36, 28, 26, 6, 1.6).translate([0, 0, 53]);
    const neck = cyl(7, 10, [0, 0, 47], 40);
    const arms = all([-1, 1].map((s) => Manifold.hull([cylX(6, 9, [s * 25, 0, 42], 40), cylX(5, 9, [s * 25, -9, 22], 40)])));
    const parts = all([
      ...[-8.4, 8.4].map((x) => cylY(5, 5, 40).translate([x, -14, 68])), cube([16, 4, 2.6], [0, -13.4, 58.5]),
      slab(24, 17, 3, 3, 0.4).rotate([90, 0, 0]).translate([0, -12.6, 34]), cyl(1.8, 12, [0, 0, 77], 24), ball(4, [0, 0, 91]), ...[-1, 1].map((s) => cylX(5.4, 5, [s * 19, 0, 66], 36)),
    ]);
    return { main: all([legs, torso, head, neck, arms]).subtract(parts), accent: parts };
  },
  ghost: () => {
    const body = sculpt((p, q) => {
      const a = Math.atan2(p[1], p[0]), drop = Math.max(0, 1 - p[2] / 26);
      let d = capsule(p, [0, 0, 8], [0, 0, 50], 21 + 3.2 * drop * Math.cos(8 * a) + 4 * drop, 21 + 3.2 * drop * Math.cos(8 * a));
      d = smax(d, capsule(q, [17, -3, 36], [30, -9, 42], 6, 5), 5);
      return d;
    }, [-41, -35, -7], [43, 37, 77]);
    const face = all([...pair(3.6, [7.6, -18.6, 54]), Manifold.sphere(1, 40).scale([4, 4, 5.6]).translate([0, -19.6, 42])]);
    return { main: body.subtract(face), accent: face, tolerance: T };
  },
  snowman: () => {
    const body = sculpt((p) => smax(smax(ellipsoid(p, [0, 0, 20], [24, 23, 22]), ellipsoid(p, [0, 0, 48], [17.5, 17, 16]), 4), ellipsoid(p, [0, 0, 71], [13, 13, 12.5]), 4), [-31, -29, -7], [33, 31, 91]);
    const hat = lathe([[0, 78], [17, 78], [18, 79], [17, 81], [10.6, 81.6], [10, 97], [9, 98], [0, 98]], 72);
    const carrot = Manifold.cylinder(15, 2.8, 0.9, 24).rotate([90, 0, 0]).translate([0, -11, 70]);
    const scarf = lathe([[8, 57], [15.6, 57], [17, 60], [15.6, 63.4], [8, 63.4]], 72).add(cube([7, 5, 20], [8, -14.6, 51]).rotate([0, 0, 4]));
    const bits = all([hat, carrot, scarf, ...pair(1.7, [4.8, -11.6, 74.6]), ball(2.1, [0, -16.8, 50]), ball(2.1, [0, -22.6, 24]), ball(2.1, [0, -22, 32])]);
    return { main: body.subtract(bits), accent: bits, tolerance: T };
  },
  fish: () => {
    const body = sculpt((p, q) => {
      let d = ellipsoid(p, [0, -4, 32], [14, 31, 21]);
      d = smax(d, ellipsoid([p[0], p[1], p[2] - 32 - Math.sign(p[2] - 32) * (p[1] - 30) * 0.6], [0, 38, 0], [3.8, 13, 9]), 5);
      d = smax(d, ellipsoid(p, [0, 0, 52], [3.2, 15, 9]), 4);
      return smax(d, ellipsoid([q[0] - (30 - q[2]) * 0.4, q[1], q[2]], [12, -4, 24], [3.4, 8, 9]), 3);
    }, [-33, -43, 3], [35, 59, 69], 1.9);
    const stand = lathe([[0, 0], [20, 0], [21, 2], [17, 6], [6, 9], [5, 16], [0, 16]], 72);
    const eyes = all(pair(3, [9.8, -24, 37]));
    return { main: body.subtract(stand).subtract(eyes), accent: stand.add(eyes), tolerance: T };
  },

  // ----------------------------------------------------------------- gifts
  hamsa: () => {
    const hand = CrossSection.union([
      circle(27, [0, -8], 96), stroke([[0, 0], [0, 48]], 15, 40), stroke([[-15.4, -4], [-15, 40]], 14, 40), stroke([[15.4, -4], [15, 40]], 14, 40),
      stroke([[-20, -14], [-33, 2], [-34, 14]], 12, 40), stroke([[20, -14], [33, 2], [34, 14]], 12, 40),
    ]).offset(-0.6, "Round").offset(0.6, "Round");
    const eye = CrossSection.union([circle(28, [0, -24], 96).intersect(circle(28, [0, 12], 96))]);
    const ring = eye.subtract(eye.offset(-2.4, "Round")).add(circle(5, [0, -6]));
    const inlay = ring.extrude(1.4).translate([0, 0, 3.2]);
    return { main: hand.add(circle(6.4, [0, -37])).subtract(circle(3, [0, -38])).extrude(4.6).subtract(inlay), accent: inlay };
  },
  pomegranate: () => {
    const fruit = radial((th, z) => {
      const u = z / 60;
      return Math.max(5, 34 * Math.sqrt(Math.max(0, 1 - ((u - 0.48) / 0.54) ** 2)) + 0.9 * Math.cos(6 * th) * Math.sin(Math.PI * u));
    }, 60, 144, 40);
    const crown = all([cyl(9, 12, [0, 0, 55], 48), around(6, poly([[-4.6, 0], [4.6, 0], [0, 15]]).extrude(3).rotate([90, 0, 90]).rotate([0, 20, 0]).translate([6.4, 0, 63]))]).subtract(cyl(5.6, 30, [0, 0, 60], 40));
    return { main: fruit.subtract(crown), accent: crown, tolerance: 0.03 };
  },
  bookmark: () => {
    const strip = rrect(30, 120, 5).subtract(circle(3, [0, 53]));
    const wave = CrossSection.union([0, 1, 2, 3, 4].map((i) => heart(13).translate([0, -44 + i * 21])));
    const inlay = wave.extrude(1.2).translate([0, 0, 1.2]);
    return { main: strip.extrude(2.4).subtract(inlay), accent: inlay };
  },
  caketopper: () => {
    const hearts = CrossSection.union([heart(58).subtract(heart(58).offset(-5, "Round")).translate([-17, 40]), heart(58).subtract(heart(58).offset(-5, "Round")).translate([17, 40])]);
    const bar = rrect(74, 5, 2).translate([0, 12]);
    const picks = [-22, 22].map((x) => poly([[x - 2.6, 13], [x + 2.6, 13], [x + 0.8, -58], [x - 0.8, -58]]));
    return { main: CrossSection.union([hearts, bar, ...picks]).extrude(4) };
  },
  giftbox: () => {
    const box = faceted([[0, 30], [34, 38], [60, 34]], 8).subtract(faceted([[3, 26], [34, 34.6], [61, 30.8]], 8));
    const lid = faceted([[0, 36], [7, 36.4], [16, 24], [21, 8]], 8).add(ball(6, [0, 0, 24], 40)).add(cyl(26, 5, [0, 0, -4.5], 72).subtract(cyl(23, 20, [0, 0, -14], 64)));
    return { main: box.translate([-42, 0, 0]), accent: lid.translate([42, 0, 4.5]) };
  },
};
