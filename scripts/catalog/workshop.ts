/** Desk, spare parts and games. */
import {
  all, around, ball, circle, CrossSection, cube, cyl, cylX, cylY, lathe, Manifold, polar, poly, radial, rrect,
  sideways, slab, stroke, upright, type Models, type Shape, type Solid, type V2, type V3,
} from "../kit";

const countersunk = (r: number, len: number) => cyl(r, len, [0, 0, -len / 2], 32).add(Manifold.cylinder(r, r, 2 * r, 32).translate([0, 0, 0.01]));

function gearShape(teeth: number, m: number): Shape {
  const ro = (teeth * m) / 2 + m, ri = (teeth * m) / 2 - 1.25 * m, s = 360 / teeth;
  return poly(Array.from({ length: teeth }, (_, i) =>
    ([[-0.31, ri], [-0.23, (ro + ri) / 2], [-0.11, ro], [0.11, ro], [0.23, (ro + ri) / 2], [0.31, ri]] as V2[]).map(([k, r]) => polar(r, (i + k) * s))).flat());
}

const chessBase: V2[] = [[0, 0], [13, 0], [13.6, 1.5], [13, 5], [9.5, 8]];
const turned = (rest: V2[]) => lathe([...chessBase, ...rest], 64);
const dome = (r: number, z: number, from = -50): V2[] => Array.from({ length: 12 }, (_, i) => {
  const [x, y] = polar(r, from + ((90 - from) * i) / 11);
  return [i === 11 ? 0 : x, z + y] as V2;
});

/** Hebrew letters drawn as strokes in a 10 × 14 box. */
const letters: Record<string, V2[][]> = {
  nun: [[[-0.5, 6], [3.5, 6], [3.5, -6], [-4, -6]]],
  gimel: [[[-2.5, 6], [2.5, 6], [2.5, -1], [3.5, -6]], [[2.5, -2], [-3.5, -6]]],
  he: [[[-4.5, 6], [4, 6], [4, -6]], [[-3.6, 1], [-3.6, -6]]],
  pe: [[[-0.5, 1], [-4, 1], [-4, 6], [4, 6], [4, -6], [-4, -6]]],
};

export const workshop: Models = {
  // ------------------------------------------------------------------ desk
  laptop: () => {
    const profile = CrossSection.union([
      stroke([[-88, 5], [92, 5]], 10), stroke([[-88, 5], [90, 66]], 10), stroke([[92, 5], [90, 66]], 10),
      stroke([[-88, 5], [-96, 20]], 9), stroke([[10, 5], [36, 47]], 8),
    ]);
    const leg = sideways(profile, 22, 1.6);
    return { main: all([leg.translate([-45, 0, 0]), leg.translate([45, 0, 0])]).trimByPlane([0, 0, 1], 0.4) };
  },
  cardholder: () => {
    const block = sideways(poly([[-30, 0], [30, 0], [30, 34], [20, 40], [-30, 16]]), 106, 2);
    const slot = (y: number, z: number) => cube([94, 13, 60], [0, 0, 30]).rotate([-14, 0, 0]).translate([0, y, z]);
    return { main: block.subtract(slot(-9, 5)).subtract(slot(12, 8)) };
  },
  tray: () => {
    const pocket = (w: number, d: number, x: number, y: number) => slab(w, d, 60, 8, 0.4).translate([x, y, 3]);
    return {
      main: slab(210, 130, 26, 13, 2)
        .subtract(all([pocket(200, 34, 0, 43), pocket(96, 80, -52, -20), pocket(98, 36, 51, 2), pocket(98, 38, 51, -41)])),
    };
  },
  gamepad: () => {
    const stem = sideways(CrossSection.union([
      stroke([[22, 4], [26, 46], [20, 104]], 11), stroke([[26, 46], [4, 38], [-22, 42], [-34, 54], [-37, 68]], 10),
    ]), 46, 2.4);
    return { main: stem.trimByPlane([0, 0, 1], 9), accent: slab(104, 96, 9, 26, 2) };
  },
  tablet: () => {
    const side = sideways(CrossSection.union([
      stroke([[-54, 5], [62, 5]], 10), stroke([[-54, 5], [-60, 20]], 10), stroke([[-34, 5], [24, 124]], 10), stroke([[62, 5], [14, 104]], 9),
    ]), 14, 1.6);
    const bars = all([cube([112, 8, 10], [0, -30, 5]), cube([112, 10, 10], [0, 62, 5]), cube([112, 8, 14], [0, 14, 104]).rotate([0, 0, 0])]);
    return { main: all([side.translate([-52, 0, 0]), side.translate([52, 0, 0]), bars]).trimByPlane([0, 0, 1], 0.4) };
  },
  clamphook: () => {
    const c = CrossSection.union([
      stroke([[-26, 62], [22, 62], [22, 26], [-18, 26]], 10), stroke([[6, 26], [6, 8], [-14, 4], [-32, 8], [-38, 20]], 9),
    ]);
    const body = sideways(c, 34, 2.4).subtract(cyl(4.3, 40, [0, -10, 10], 6).translate([0, 0, 6]));
    return { main: body, accent: cyl(4, 30, [44, -8, 0], 40).add(radial((th) => 13 + 1.4 * Math.cos(8 * th), 9, 96, 1).translate([44, -8, 0])) };
  },
  lidbox: () => {
    const W = 92, D = 66;
    const box = slab(W, D, 46, 10, 1.4).subtract(slab(W - 5, D - 5, 60, 7.6, 0.3).translate([0, 0, 2.6]));
    const lid = slab(W, D, 6, 10, 1.4).add(rrect(W - 5.6, D - 5.6, 7.3).subtract(rrect(W - 10, D - 10, 5.1)).extrude(5).translate([0, 0, 5.9]));
    const grooves = all([-3, -2, -1, 0, 1, 2, 3].map((i) => cube([2, 200, 1.6], [i * 12, 0, 0])));
    return { main: box.translate([0, 40, 0]), accent: lid.subtract(grooves).translate([0, -40, 0]) };
  },
  pentower: () => {
    const cups: [number, number, number, number][] = [[-24, 8, 23, 92], [20, 16, 21, 68], [2, -22, 19, 44]];
    return { main: all(cups.map(([x, y, r, h]) => cyl(r, h, [x, y, 0], 96))).subtract(all(cups.map(([x, y, r, h]) => cyl(r - 2.6, h, [x, y, 3], 80)))) };
  },
  watchstand: () => {
    const body = Manifold.hull([slab(66, 80, 6, 22, 1.4), slab(54, 14, 6, 6, 1).translate([0, 16, 58])]);
    const face = cyl(16.2, 22, [0, 0, -5]).add(cyl(9, 80, [0, 0, -60], 40)).rotate([47, 0, 0]).translate([0, -15.5, 33]);
    return { main: body.subtract(face).subtract(cube([7, 60, 8], [0, 24, 2])) };
  },

  // ----------------------------------------------------------------- parts
  herringbone: () => {
    const half = gearShape(22, 2.6).extrude(9, 10, 12);
    const gear = half.add(half.mirror([0, 0, 1])).translate([0, 0, 9]);
    const windows = around(6, cyl(6, 60, [16.6, 0, -5], 40));
    return { main: gear.add(cyl(11, 24, [0, 0, 0])).subtract(windows).subtract(cyl(4.1, 60, [0, 0, -5], 48).add(cube([3, 6, 60], [0, 3.4, 10]))) };
  },
  pulley: () => {
    const wheel = lathe([[0, 0], [29, 0], [30, 1.2], [30, 3], [23, 8], [22, 10], [23, 12], [30, 17], [30, 18.8], [29, 20], [0, 20]], 120);
    return { main: wheel.subtract(cyl(11.1, 7.2, [0, 0, 13], 72)).subtract(cyl(5, 60, [0, 0, -5], 48)).subtract(around(5, cyl(3, 60, [16, 0, -5], 28))) };
  },
  spacers: () => {
    const ring = (ro: number, ri: number, h: number, x: number, y: number) => cyl(ro, h, [x, y, 0], 56).subtract(cyl(ri, h + 9, [x, y, -4], 40));
    const parts: Solid[] = [];
    [[7, 2.7], [9, 3.2], [11, 4.3], [13, 5.3]].forEach(([ro, ri], i) => [4, 8, 14].forEach((h, j) => parts.push(ring(ro, ri, h, i * 28 - 40, j * 30 - 30))));
    return { main: all(parts) };
  },
  furniturefoot: () => {
    const foot = lathe([[0, 0], [17, 0], [19, 2], [19, 4], [25, 44], [27, 46], [27, 52], [0, 52]], 96);
    return { main: foot.subtract(cyl(3, 80, [0, 0, -5], 32)).subtract(cyl(7, 36, [0, 0, -1], 48)) };
  },
  pipeclamp: () => {
    const shape = CrossSection.union([circle(18.5, [0, 21], 96), rrect(78, 6, 2).translate([0, 3])]).subtract(circle(14.2, [0, 21], 96)).subtract(poly([[-9.6, 30], [9.6, 30], [14, 60], [-14, 60]]));
    const body = sideways(shape, 20, 1).rotate([0, 0, 90]);
    return { main: all([-26, 26].reduce<Solid[]>((a, x) => [a[0].subtract(countersunk(2.4, 40).translate([x, 0, 3.6]))], [body])) };
  },
  grommet: () => {
    const sleeve = lathe([[26, 0], [38, 0], [39, 1.4], [38, 3], [31, 3.4], [30.4, 24], [27.4, 24], [27.4, 3], [26, 3]], 120);
    const lid = cyl(26.9, 3, [0, 0, 0], 96).subtract(Manifold.hull([cyl(7, 20, [0, -18, -5], 40), cyl(7, 20, [0, -40, -5], 40)])).add(cyl(5, 4.6, [0, 12, 0], 40));
    return { main: sleeve.translate([-34, 0, 0]), accent: lid.translate([38, 0, 0]) };
  },
  starknob: () => {
    const grip = radial((th, z) => (24 + 3.6 * Math.cos(6 * th)) * (z < 2 ? 0.94 + 0.03 * z : z > 12 ? 1 - ((z - 12) / 4) ** 2 * 0.08 : 1), 16, 180, 16);
    return { main: grip.add(cyl(11.5, 24)).subtract(Manifold.cylinder(7.2, 7.6, 7.6, 6).translate([0, 0, -0.5])).subtract(cyl(4.2, 60, [0, 0, -5], 40)) };
  },
  handle: () => {
    const arc = CrossSection.union([stroke([[-60, 4], [-54, 22], [-38, 31], [38, 31], [54, 22], [60, 4]], 12, 36), rrect(24, 6, 2).translate([-62, 3]), rrect(24, 6, 2).translate([62, 3])]);
    const body = sideways(arc, 20, 3).rotate([0, 0, 90]);
    return { main: body.trimByPlane([0, 0, 1], 0).subtract(all([-62, 62].map((x) => cyl(2.2, 17, [x, 0, -3], 32)))) };
  },
  hinge: () => {
    const L = 78, r = 6, gap = 0.4, k = L / 5;
    const plate = (side: 1 | -1) => slab(L, 38, 4.4, 5, 0.6).translate([0, side * (19 + r + gap), 0]);
    const arm = (i: number, side: 1 | -1) => cylX(r, k - 2 * gap, [-L / 2 + k * (i + 0.5), 0, r]).add(cube([k - 2 * gap, r + 6, 4.4], [-L / 2 + k * (i + 0.5), side * (r / 2 + 3), 2.2]));
    const pin = cylX(2.7, L - 2, [0, 0, r], 36);
    const holes = (side: 1 | -1) => all([-26, 0, 26].map((x) => countersunk(2.1, 30).translate([x, side * 28, 2.4])));
    const a = all([plate(1), arm(0, 1), arm(2, 1), arm(4, 1), pin]).subtract(holes(1));
    const b = all([plate(-1), arm(1, -1), arm(3, -1)]).subtract(cylX(2.7 + gap, L + 9, [0, 0, r], 36)).subtract(holes(-1));
    return { main: a, accent: b };
  },
  cornerguard: () => {
    const one = Manifold.hull([[-1, -1, -1], [1, -1, -1], [-1, 1, -1], [1, 1, -1], [-1, -1, 1], [1, -1, 1], [-1, 1, 1], [1, 1, 1]].map(([x, y, z]) => ball(6, [x * 12, y * 12, z * 12 + 18], 32)))
      .subtract(cube([60, 60, 60], [33.5, 33.5, -15.5 + 0]));
    return { main: all([-24, 24].flatMap((x) => [-24, 24].map((y) => one.rotate([180, 0, 0]).translate([x, y, 36])))) };
  },

  // ----------------------------------------------------------------- games
  dice: () => {
    const at = 19;
    const block = Manifold.hull([-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => ball(8, [x * at, y * at, z * at], 40)))));
    const d = 12;
    const faces: [V2[], V3][] = [
      [[[0, 0]], [0, 0, 0]], [[[-d, -d], [d, d], [-d, d], [d, -d], [-d, 0], [d, 0]], [180, 0, 0]],
      [[[-d, -d], [d, d]], [90, 0, 0]], [[[-d, -d], [d, d], [-d, d], [d, -d], [0, 0]], [-90, 0, 0]],
      [[[-d, -d], [0, 0], [d, d]], [0, 90, 0]], [[[-d, -d], [d, d], [-d, d], [d, -d]], [0, -90, 0]],
    ];
    const pips = all(faces.map(([p, turn]) => all(p.map(([x, y]) => cyl(4.2, 2, [x, y, 25], 36))).rotate(turn)));
    return { main: block.subtract(pips), accent: pips };
  },
  chess: () => {
    const pawn = turned([[6, 18], [5.2, 22], [8.4, 24], [5, 26], ...dome(7, 32)]);
    const rook = turned([[8, 20], [7.6, 26], [10.6, 30], [10.6, 40], [0, 40]]).subtract(cyl(7, 9, [0, 0, 36])).subtract(all([0, 60, 120].map((a) => cube([30, 3.6, 9], [0, 0, 40.5]).rotate([0, 0, a]))));
    const bishop = turned([[6, 22], [5, 32], [8.6, 34.5], [5, 37], [7.6, 43], [6.6, 49], [2.4, 55], [2.8, 57.5], [0, 60]]).subtract(cube([20, 2.4, 14], [6, 0, 50]).rotate([0, 0, 0]));
    const queen = turned([[6.4, 24], [5, 40], [9, 43], [5.6, 46], [10, 58], [0, 58]]).subtract(around(8, ball(2.6, [10, 0, 58.6], 20))).add(ball(4, [0, 0, 59]));
    const king = turned([[6.8, 26], [5.4, 44], [9.6, 47], [6, 50], [10, 61], [6, 64], [0, 65]]).add(cube([3.6, 3.6, 14], [0, 0, 69])).add(cube([10.5, 3.6, 3.6], [0, 0, 70.5]));
    const head = poly([[-9, 8], [8, 8], [9, 20], [7, 36], [1, 46], [-1, 50], [-4, 45], [-13, 36], [-15, 31], [-11, 27.5], [-5, 30], [-3, 27], [-9, 17]]).offset(1, "Round");
    const knight = turned([[0, 9]]).add(sideways(head, 11, 2.4).rotate([0, 0, 90]));
    return { main: all([pawn, rook, knight, bishop, queen, king].map((s, i) => s.translate([(i % 3) * 36 - 36, i < 3 ? -18 : 18, 0]))) };
  },
  tictactoe: () => {
    const cells = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => [x * 40, y * 40] as V2));
    const board = slab(128, 128, 9, 8, 1.4).subtract(all(cells.map(([x, y]) => slab(36, 36, 20, 4, 0.3).translate([x, y, 3.4]))));
    const cross = CrossSection.union([stroke([[-10, -10], [10, 10]], 7), stroke([[-10, 10], [10, -10]], 7)]).extrude(7);
    const ring = circle(14).subtract(circle(7.4)).extrude(7);
    return { main: board, accent: all(cells.map(([x, y], i) => (i % 2 ? ring : cross).translate([x, y, 3.45]))) };
  },
  tangram: () => {
    const u = 34;
    const shapes: V2[][] = [
      [[0, 0], [4, 0], [2, 2]], [[0, 0], [2, 2], [0, 4]], [[4, 0], [4, 2], [3, 1]], [[3, 1], [4, 2], [3, 3], [2, 2]],
      [[2, 2], [3, 3], [1, 3]], [[4, 2], [4, 4], [2, 4]], [[1, 3], [3, 3], [2, 4], [0, 4]],
    ];
    const piece = (s: V2[]) => {
      const p = poly(s.map(([x, y]) => [(x - 2) * u, (y - 2) * u] as V2));
      return all([p.offset(-1, "Miter").extrude(7), p.offset(-0.5, "Miter").extrude(5.8).translate([0, 0, 0.6])]);
    };
    return { main: all([0, 3, 5, 6].map((i) => piece(shapes[i]))), accent: all([1, 2, 4].map((i) => piece(shapes[i]))) };
  },
  dreidel: () => {
    const s = 34;
    const body = slab(s, s, 34, 4, 1.4).translate([0, 0, 20]);
    const tip = Manifold.hull([slab(s, s, 1, 4, 0.3).translate([0, 0, 21.4]), cyl(2.2, 1, [0, 0, 0], 28)]);
    const stem = cyl(4.4, 26, [0, 0, 52], 40).add(ball(6, [0, 0, 78], 32));
    const marks = all(Object.values(letters).map((strokes, i) =>
      upright(CrossSection.union(strokes.map((p) => stroke(p, 2.9, 20))), 1.6, -s / 2 - 0.4).translate([0, 0, 37]).rotate([0, 0, -i * 90])));
    return { main: all([body, tip, stem]).subtract(marks), accent: marks };
  },
  rocket: () => {
    const full = lathe([[0, 0], [11, 0], [13, 6], [17, 12], [22, 34], [23, 56], [20, 80], [12, 100], [4, 113], [0, 116]], 96);
    const fins = around(3, poly([[14, 14], [22, 42], [40, 16], [42, 0], [36, 0], [28, 10]]).offset(1.4, "Round").extrude(5).rotate([90, 0, 0]).translate([0, 2.5, 0]), 30);
    const port = cylY(8, 60, 48).translate([0, -30, 60]);
    const nose = full.trimByPlane([0, 0, 1], 82);
    const glass = full.intersect(cylY(8, 8, 48).translate([0, -19.6, 60]));
    return { main: full.subtract(nose).subtract(fins).subtract(glass), accent: all([nose, fins, glass]).subtract(port.intersect(cube([1, 1, 1], [0, 0, -99]))) };
  },
  car: () => {
    const profile = CrossSection.union([
      CrossSection.hull([circle(8, [-44, 18]), circle(8, [44, 18]), circle(4, [-46, 12]), circle(4, [46, 12])]),
      CrossSection.hull([circle(6, [-18, 40]), circle(6, [20, 40]), circle(4, [-32, 20]), circle(4, [34, 20])]),
    ]);
    const windows = CrossSection.union([
      poly([[-24, 27], [-2, 27], [-2, 40], [-16, 40]]).offset(1.4, "Round"), poly([[4, 27], [27, 27], [19, 40], [4, 40]]).offset(1.4, "Round"),
    ]);
    const body = sideways(profile, 42, 3).subtract(sideways(windows, 80, 0.1));
    const wheel = (y: number, side: number) => cylX(12, 9, [side * 23, y, 12], 64).subtract(cylX(6, 5, [side * 28, y, 12], 40));
    const wheels = all([-28, 28].flatMap((y) => [-1, 1].map((s) => wheel(y, s))));
    const wells = all([-28, 28].flatMap((y) => [-1, 1].map((s) => cylX(14.37, 10.73, [s * 23.05, y + 0.07, 12.03], 62))));
    const axles = all([-28, 28].map((y) => cylX(4.6, 38, [0, y, 12], 32)));
    return { main: body.subtract(wells).subtract(axles), accent: wheels.add(axles) };
  },
  castle: () => {
    const wall = lathe([[0, 0], [34, 0], [35, 2], [31, 12], [29, 78], [35, 88], [35, 104], [0, 104]], 96);
    const crenels = around(6, cube([80, 11, 14], [40, 0, 101]));
    const door = upright(CrossSection.hull([circle(10, [0, 20]), poly([[-10, -2], [10, -2], [10, 4], [-10, 4]])]), 14, -36);
    const slits = all([[40, 45], [150, 55], [270, 40], [270, 64], [330, 60]].map(([a, z]) => cube([20, 5, 14], [30, 0, z]).rotate([0, 0, a === 270 ? 270 : a])));
    const courses = all([20, 32, 44, 56, 68].map((z) => lathe([[27, z], [40, z], [40, z + 1.4], [27, z + 1.4]], 96).intersect(cyl(80, 200))));
    const shell = wall.subtract(cyl(24, 100, [0, 0, 5], 80)).subtract(crenels);
    return { main: shell.subtract(door).subtract(slits).subtract(courses.subtract(cyl(29.4, 200, [0, 0, 0], 96))) };
  },
};
