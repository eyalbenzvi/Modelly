/** Home, kitchen and garden. */
import {
  all, around, ball, circle, CrossSection, cube, cyl, cylY, faceted, heart, lathe, Manifold, polar, poly, radial, rrect,
  sideways, slab, star, stroke, upright, type Models, type Shape, type Solid, type V2,
} from "../kit";

const cutter = (shape: Shape): Solid =>
  shape.offset(1.3, "Round").subtract(shape).extrude(17).add(shape.offset(5, "Round").subtract(shape).extrude(2.6));

export const household: Models = {
  // ------------------------------------------------------------------ home
  bowl: () => {
    const H = 58;
    const r = (th: number, z: number) => {
      const u = Math.max(0, z) / H;
      return 36 + 46 * u ** 0.62 + 3.4 * u * Math.cos(10 * th + 1.6 * u);
    };
    return { main: radial(r, H, 160, 26).subtract(radial((th, z) => r(th, z - 3.4) - 2.4, H, 160, 24, 3.4)), tolerance: 0.04 };
  },
  candle: () => {
    const body = lathe([[0, 0], [42, 0], [44, 2.5], [43, 6], [26, 10], [15, 15], [12, 24], [13, 31], [18, 36], [18, 47], [16.5, 48.5], [0, 48.5]]);
    return { main: body.subtract(cyl(11.4, 30, [0, 0, 26])).subtract(around(24, ball(2.6, [44.2, 0, 4], 16))) };
  },
  lampshade: () => {
    const H = 118;
    const r = (th: number, z: number) => 72 - 30 * (z / H) + 3.4 * Math.asin(Math.sin(22 * th)) * 0.7;
    const wall = radial(r, H, 264, 8).subtract(radial((th, z) => r(th, z) - 2, H + 2, 264, 8, -1));
    const ring = cyl(26, 3.4, [0, 0, H - 3.4]).subtract(cyl(20.6, 8, [0, 0, H - 6]));
    const spokes = around(4, cube([16.5, 6, 3.4], [31, 0, H - 1.7]));
    return { main: all([wall, ring, spokes]), tolerance: 0.02 };
  },
  doorstop: () => {
    const wedge = sideways(poly([[-58, 0], [58, 0], [58, 5], [-50, 35], [-58, 35]]), 42, 2);
    const grips = all([0, 1, 2, 3, 4, 5].map((i) => cylY(1.6, 60, 20).rotate([0, 0, 90]).translate([0, 44 - i * 9, 8.7 + i * 2.5])));
    return { main: wedge.subtract(grips).subtract(sideways(circle(6.5, [-44, 20]), 60, 0.1)) };
  },
  coaster: () => {
    const petals = CrossSection.union(Array.from({ length: 10 }, (_, i) =>
      CrossSection.hull([circle(5, polar(14, i * 36)), circle(2, polar(39, i * 36))])));
    const inlay = petals.add(circle(7)).extrude(1.4).translate([0, 0, 3]);
    const disc = lathe([[0, 0], [47, 0], [49, 2], [49, 6], [48, 6.6], [45.5, 6.6], [44.5, 4.4], [0, 4.4]], 128);
    return { main: disc.subtract(inlay), accent: inlay };
  },
  soapdish: () => {
    const tray = slab(124, 86, 20, 22, 2).subtract(slab(117, 79, 40, 18.5, 0.3).translate([0, 0, 4]));
    const ribs = all([-3, -2, -1, 0, 1, 2, 3].map((i) => cube([5, 66 - Math.abs(i) * 5, 8], [i * 14, 0, 7])));
    const drains = all([-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((i) => slab(4, 34, 20, 1.9, 0.1).translate([i * 14, 0, -5])));
    return { main: tray.add(ribs).subtract(drains) };
  },
  toothbrush: () => {
    const base = slab(116, 50, 9, 24, 1.4).subtract(slab(106, 40, 9, 19, 0.3).translate([0, 0, 6]));
    const posts = all([-46, 46].map((x) => cyl(6, 80, [x, 0, 4])));
    const holes = all([-27, -9, 9, 27].map((x) => cyl(7.4, 30, [x, 0, 68], 40)));
    return { main: slab(116, 50, 8, 24, 1.4).translate([0, 0, 78]).subtract(holes).add(posts), accent: base.subtract(posts) };
  },
  keyrack: () => {
    const plate = slab(190, 52, 8, 14, 1.6).rotate([90, 0, 0]).translate([0, 0, 26]);
    const hook = sideways(stroke([[-3, 17], [-13, 12], [-21, 13], [-24, 21]], 7, 28), 9, 1.4);
    const screws = all([-82, 82].map((x) => cylY(2.3, 40, 28).translate([x, 0, 38]).add(Manifold.cylinder(3, 4.8, 2.3, 32).rotate([-90, 0, 0]).translate([x, -8.01, 38]))));
    return { main: all([plate, ...[-68, -34, 0, 34, 68].map((x) => hook.translate([x, 0, 0]))]).subtract(screws) };
  },
  bookend: () => {
    const base = slab(110, 104, 5, 10, 1);
    const wall = upright(CrossSection.hull([rrect(110, 40, 6).translate([0, 20]), circle(55, [0, 95], 96)]), 7, 45);
    const arches = [42, 29, 16].map((r, i) => upright(CrossSection.hull([circle(r, [0, 95], 72), poly([[-r, 12], [r, 12], [r, 14], [-r, 14]])]), i % 2 ? 10 : 4, 44));
    return { main: base.add(wall).subtract(arches[0]).add(arches[1].intersect(cube([200, 5.5, 400], [0, 49.2, 0]))).subtract(arches[2]) };
  },
  lantern: () => {
    const wall = cyl(39, 96, [0, 0, 0], 120).subtract(cyl(36.4, 96, [0, 0, 4], 96));
    const cuts: Solid[] = [];
    for (let row = 0; row < 5; row++)
      for (let i = 0; i < 12; i++) {
        const w = 4.6 + (row % 2) * 1.6;
        cuts.push(Manifold.cylinder(12, w, w, 4).scale([1.35, 1, 1]).rotate([0, 90, 0]).translate([33, 0, 18 + row * 15]).rotate([0, 0, (i + (row % 2) / 2) * 30]));
      }
    return { main: wall.subtract(all(cuts)) };
  },

  // --------------------------------------------------------------- kitchen
  eggcup: () => ({
    main: lathe([[0, 0], [24, 0], [25, 2], [22, 5], [9, 10], [8, 18], [14, 25], [23, 35], [25.5, 47], [24, 48], [22.8, 47], [20.6, 36.5], [13, 28.5], [0, 26]]),
  }),
  napkins: () => {
    const side = upright(CrossSection.hull([circle(48, [0, 56], 96), rrect(130, 10, 4).translate([0, 6])]), 5, 0);
    const windows = upright(CrossSection.union([
      heart(44).translate([0, 62]), ...[-37, 37].map((x) => heart(20).translate([x, 34])),
    ]), 90, -45);
    return { main: all([slab(132, 52, 6, 10, 1.2), side.translate([0, -22, 0]), side.translate([0, 17, 0])]).subtract(windows) };
  },
  spoonrest: () => {
    const outline = CrossSection.union([circle(42, [0, -26], 96), CrossSection.hull([circle(16, [0, 0]), circle(12, [0, 72])])]).offset(8, "Round").offset(-8, "Round");
    const at = (i: number, z: number, h: number) => outline.offset(-i, "Round").extrude(h).translate([0, 0, z]);
    const mouth = cube([13, 30, 20], [0, 84, 13]);
    return { main: all([at(1.5, 0, 1.6), at(0, 1.5, 11)]).subtract(at(3.2, 3, 30)).subtract(mouth) };
  },
  trivet: () => {
    const cells: Shape[] = [];
    for (let i = -6; i <= 6; i++)
      for (let j = -6; j <= 6; j++) {
        const at: V2 = [(i + j / 2) * 17, j * 14.72];
        if (Math.hypot(...at) < 68) cells.push(CrossSection.circle(8, 6).rotate(30).translate(at));
      }
    const disc = lathe([[0, 0], [82, 0], [84, 2], [84, 7], [82.5, 8.5], [0, 8.5]], 128);
    return { main: disc.subtract(CrossSection.union(cells).extrude(30).translate([0, 0, -5])).subtract(cyl(79, 4, [0, 0, 7], 96)) };
  },
  cutterstar: () => ({ main: cutter(star(5, 40, 19).offset(-3, "Round").offset(3, "Round")) }),
  cutterheart: () => ({ main: cutter(heart(72).offset(-2, "Round").offset(2, "Round")) }),
  funnel: () => ({
    main: lathe([[5.4, 0], [7.4, 0], [9.6, 34], [48, 74], [48, 88], [50, 88], [50.5, 89], [50, 90], [46, 90], [46, 75], [7.6, 35]].reverse() as V2[])
      .add(cube([14, 9, 4], [54, 0, 87]).subtract(cyl(2.6, 20, [57, 0, 78], 28))),
  }),
  juicer: () => {
    const dish = lathe([[0, 0], [42, 0], [46, 3], [52, 24], [50, 25], [48.6, 24], [43.6, 7], [40, 4], [0, 4]], 120);
    const cone = radial((th, z) => 21 * (1 - Math.min(1, z / 47) ** 1.8) + 2.6 + 1.5 * Math.cos(10 * th) * (1 - z / 50), 47, 160, 24, 3);
    const spout = Manifold.hull([cyl(6, 4, [0, -48, 21.2]), cyl(3.4, 4, [0, -60, 21.2])]).subtract(Manifold.hull([cyl(3.8, 9, [0, -42, 22.6]), cyl(1.6, 9, [0, -62, 22.6])]));
    return { main: all([dish, cone, spout]).subtract(cube([7.4, 14, 9], [0, -50, 27])), tolerance: 0.03 };
  },
  scoops: () => {
    const scoop = (r: number, h: number, y: number) => {
      const handle = slab(15, 74, 4.6, 7, 0.8).subtract(cyl(3, 20, [0, 28, -5], 28)).rotate([0, 0, -90]).translate([r + 34, 0, 0]);
      return cyl(r + 2, h + 2.4).add(handle).subtract(cyl(r, h + 9, [0, 0, 2.4])).translate([-30, y, 0]);
    };
    return { main: all([scoop(21, 24, -34), scoop(16.5, 19, 12), scoop(13, 15.5, 48)]) };
  },
  stopper: () => {
    const plug = lathe([[0, 0], [8.4, 0], [9, 1.5], [9.4, 7], [8.5, 8.2], [9.8, 14], [8.9, 15.2], [10.2, 21], [9.3, 22.5], [10, 26], [16, 29], [17, 32], [0, 32]], 72);
    return { main: plug, accent: faceted([[32.02, 15], [40, 21], [52, 15], [58, 6]], 8) };
  },

  // ---------------------------------------------------------------- garden
  plantlabels: () => {
    const stake = (x: number) => poly([[-20, 0], [20, 0], [24, 4], [24, 26], [20, 30], [5, 30], [4, 92], [0, 104], [-4, 92], [-5, 30], [-20, 30], [-24, 26], [-24, 4]]).translate([x, 0]);
    const leaf = (len: number, w: number, a: number, at: V2) => {
      const r = (len * len + w * w) / (4 * w);
      return circle(r, [r - w, 0], 120).intersect(circle(r, [w - r, 0], 120)).rotate(a).translate(at);
    };
    const signs = [
      CrossSection.union([leaf(16, 4, 60, [-6, 16]), leaf(16, 4, -60, [6, 16]), stroke([[0, 5], [0, 22]], 1.8)]),
      CrossSection.union([circle(6, [0, 12]), leaf(10, 2.6, 40, [-4, 22]), leaf(10, 2.6, -40, [4, 22])]),
      CrossSection.union([0, 72, 144, 216, 288].map((a) => circle(3.6, [polar(6, a + 90)[0], 15 + polar(6, a + 90)[1]])).concat(circle(2.4, [0, 15]))),
    ];
    const inlay = all(signs.map((s, i) => s.translate([(i - 1) * 56, 0]).extrude(1.2).translate([0, 0, 2.2])));
    return { main: all([-56, 0, 56].map((x) => stake(x).extrude(3.4))).subtract(inlay), accent: inlay };
  },
  hangingpot: () => {
    const pot = faceted([[0, 24], [16, 42], [44, 56], [72, 52]], 10).subtract(faceted([[4, 20], [17, 37.5], [44, 51], [73, 47.4]], 10));
    const eyes = around(3, cylY(2.6, 30, 28).rotate([0, 0, 90]).translate([48, 0, 65]));
    const drains = around(4, cyl(2.8, 20, [11, 0, -5], 24));
    return { main: pot.subtract(eyes).subtract(drains) };
  },
  spike: () => {
    const outer = lathe([[0, 0], [2, 0], [9, 62], [16, 82], [19, 84], [19, 104], [0, 104]], 72);
    const inner = lathe([[0, 12], [1.6, 12], [6.4, 62], [13.6, 82], [15.6, 86], [15.6, 105], [0, 105]], 60);
    const holes = all([24, 36, 48].map((z, i) => around(3, cylY(1.5, 40, 20).rotate([0, 0, 90]).translate([10, 0, z]), i * 40)));
    const wings = around(3, poly([[0, 52], [15, 80], [0, 80]]).extrude(3).rotate([90, 0, 0]).translate([0, 1.5, 0]));
    return { main: all([outer, wings]).subtract(inner).subtract(holes) };
  },
  flutedpot: () => {
    const H = 88;
    const r = (th: number, z: number) => 42 + 12 * (z / H) + 2.2 * Math.abs(Math.cos(14 * th));
    const pot = radial(r, H, 224, 10, 3).subtract(radial((_t, z) => 38.6 + 12 * ((z - 3) / H), H, 96, 6, 7)).subtract(around(5, cyl(3, 20, [16, 0, -5], 24)));
    const dish = lathe([[0, 0], [54, 0], [57, 2], [58, 14], [57, 15], [55.4, 14], [54, 3], [0, 3]], 120).translate([0, 0, 0]);
    return { main: pot.translate([0, 0, 0.02]), accent: dish, tolerance: 0.03 };
  },
  birdfeeder: () => {
    const tray = lathe([[0, 0], [60, 0], [64, 3], [66, 16], [64.6, 17], [63, 16], [60.6, 5], [58, 4], [0, 4]], 128).subtract(around(8, cyl(1.8, 20, [44, 0, -5], 20)));
    const posts = around(4, cyl(4, 86, [44, 0, 3], 32));
    const silo = cyl(20, 78, [0, 0, 11], 72).subtract(cyl(17.8, 90, [0, 0, 3], 64)).add(around(3, cube([18, 4, 14], [10, 0, 10])));
    const roof = lathe([[0, 86], [70, 86], [71, 88], [14, 122], [8, 130], [0, 132]], 128).subtract(lathe([[0, 85], [60, 85], [60, 89.2], [21, 104], [0, 108]], 96));
    return { main: all([tray, posts, silo]).subtract(roof), accent: roof.subtract(cylY(3.2, 60, 28).translate([0, 0, 124])).subtract(posts) };
  },
  seedtray: () => {
    const cup = Manifold.hull([slab(48, 48, 1, 8, 0.2).translate([0, 0, 52]), slab(34, 34, 1, 6, 0.2)]);
    const hollow = Manifold.hull([slab(44.4, 44.4, 1, 7, 0.2).translate([0, 0, 53]), slab(30.4, 30.4, 1, 5, 0.2).translate([0, 0, 2.2])]);
    const at = [-50, 0, 50].flatMap((x) => [-25, 25].map((y) => [x, y] as V2));
    const top = slab(156, 106, 3, 10, 0.6).translate([0, 0, 50]);
    return {
      main: all([top, ...at.map(([x, y]) => cup.translate([x, y, 0]))])
        .subtract(all(at.map(([x, y]) => hollow.add(cyl(3, 10, [0, 0, -4], 24)).translate([x, y, 0])))),
    };
  },
};
