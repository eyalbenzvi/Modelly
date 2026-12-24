/** Gifts and holidays. */
import {
  all, around, ball, circle, CrossSection, cube, cyl, cylY, heart, lathe, Manifold, polar, poly, rrect,
  sideways, slab, star, stroke, upright, type Models, type V2,
} from "../kit";

export const gifts: Models = {
  menorah: () => {
    const cz = 116;
    const arms = CrossSection.union([24, 46, 68, 90].map((r) =>
      stroke(Array.from({ length: 31 }, (_, i) => { const [x, y] = polar(r, 180 + i * 6); return [x, cz + y] as V2; }), 7.5, 24)));
    const stem = rrect(9, 124, 3).translate([0, 70]);
    const frame = upright(CrossSection.union([arms, stem]), 10, -5);
    const spots = [-90, -68, -46, -24, 0, 24, 46, 68, 90].map((x) => [x, x === 0 ? 132 : cz] as V2);
    const cup = lathe([[0, 0], [5, 0], [9, 5], [9.4, 13], [0, 13]], 48);
    const cups = all(spots.map(([x, z]) => cup.translate([x, 0, z - 2])));
    const wells = all(spots.map(([x, z]) => cyl(5.6, 20, [x, 0, z + 2], 40)));
    const base = slab(150, 62, 12, 20, 2.4);
    return { main: all([frame, cups]).subtract(wells).subtract(base), accent: base };
  },
  mezuzah: () => {
    const body = Manifold.hull([slab(24, 13, 132, 5.6, 1.2), slab(24, 5, 132, 1, 0.6).translate([0, 4, 0])]);
    const channel = Manifold.hull([cyl(5, 104, [0, 1, 14], 40), cyl(5, 104, [0, 12, 14], 40)]);
    const screws = all([7, 125].map((z) => cylY(1.9, 60, 28).translate([0, 0, z])));
    const shin = upright(CrossSection.union([stroke([[6.4, 7], [5.6, -4], [0, -7], [-5.6, -4], [-6.4, 7]], 2.6, 20), stroke([[0, 7], [0, -6]], 2.6, 20)]), 2.4, -7.2).translate([0, 0, 98]);
    return { main: body.subtract(channel).subtract(screws).subtract(shin), accent: shin };
  },
  heartbox: () => {
    const h = heart(96).offset(-3, "Round").offset(3, "Round");
    const box = h.extrude(34).subtract(h.offset(-2.6, "Round").extrude(60).translate([0, 0, 2.6]));
    const lid = h.extrude(4).add(h.offset(-2.9, "Round").subtract(h.offset(-5.2, "Round")).extrude(5).translate([0, 0, 3.9]));
    return { main: box.translate([-52, 0, 0]), accent: lid.translate([52, 0, 0]) };
  },
  trophy: () => {
    const cup = lathe([[0, 22], [14, 22], [15, 24], [8, 28], [6, 38], [9, 44], [25, 54], [33, 74], [35, 98], [34, 99], [32.4, 98], [30, 75], [22, 58], [0, 52]], 96);
    const grip = (s: number) => upright(stroke([[31, 90], [44, 91], [48, 80], [42, 68], [26, 61]].map(([x, z]) => [x * s, z] as V2), 6, 28), 7, -3.5);
    const seal = upright(star(5, 11, 5).translate([0, 78]), 8, -36.4).intersect(cyl(35.2, 200, [0, 0, 0], 96));
    const base = slab(54, 54, 22, 6, 2);
    return { main: all([cup, grip(1), grip(-1)]).subtract(seal), accent: base.add(seal.subtract(cyl(31.8, 200, [0, 0, 0], 96)).intersect(cube([200, 200, 60], [0, 0, 80]))) };
  },
  ringdish: () => {
    const dish = lathe([[0, 0], [38, 0], [46, 4], [54, 14], [53, 15.4], [51.4, 14.6], [44, 7], [36, 3.4], [0, 3.4]], 128);
    const cone = lathe([[0, 3], [11, 3], [9, 12], [6, 40], [3.4, 54], [0, 56]], 64);
    return { main: all([dish, cone]).subtract(around(36, ball(1.6, [53.8, 0, 15.6], 14))) };
  },
  ornament: () => {
    const outer = star(6, 42, 24), ring = outer.subtract(outer.offset(-5, "Miter"));
    const links = CrossSection.union([0, 60, 120].map((a) => rrect(66, 3, 1).rotate(a + 30))).intersect(outer);
    const core = star(6, 20, 11.5);
    const loop = circle(6, [0, 45.5]).subtract(circle(3, [0, 45.5]));
    return { main: CrossSection.union([ring, links.subtract(core), loop]).extrude(5), accent: core.extrude(6.4) };
  },
  photoframe: () => {
    const border = slab(128, 178, 11, 8, 2.4).subtract(cube([94, 144, 40], [0, 0, 0])).subtract(cube([103, 153, 8.6], [0, 0, 1.3]));
    const lean = border.rotate([90, 0, 0]).translate([0, 0, 89]).rotate([-12, 0, 0]);
    const foot = sideways(CrossSection.union([stroke([[4, 5], [66, 5]], 9), stroke([[66, 5], [24, 78]], 9), stroke([[24, 78], [15, 52]], 8)]), 12, 1.6);
    return { main: all([lean, foot.translate([-55, 0, 0]), foot.translate([55, 0, 0])]).trimByPlane([0, 0, 1], 1.4) };
  },
  keychain: () => {
    const house = poly([[-20, -18], [20, -18], [20, 6], [0, 26], [-20, 6]]).offset(3, "Round");
    const mark = heart(18).translate([0, -3]);
    const tag = CrossSection.union([house, circle(7, [0, 32])]).subtract(circle(3.6, [0, 32]));
    const inlay = mark.extrude(4.2);
    return { main: tag.extrude(4.2).subtract(inlay), accent: inlay };
  },
};
