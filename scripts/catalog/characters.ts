/** Little animals, sculpted as signed distance fields. They all face -Y. */
import {
  all, ball, capsule, ellipsoid, faceted, flatBelow, lathe, level, Manifold, smax,
  type Models, type Solid, type V3,
} from "../kit";

type Field = (p: V3, q: V3) => number;
/** `q` is the point mirrored to the right side, so limbs are written once. */
const sculpt = (f: Field, min: V3, max: V3, edge = 2) =>
  flatBelow(level((p) => f(p, [Math.abs(p[0]), p[1], p[2]]), min, max, edge), 0);
const pair = (r: number, [x, y, z]: V3) => [ball(r, [x, y, z]), ball(r, [-x, y, z])];
const T = 0.05;

export const characters: Models = {
  cat: () => {
    const body = sculpt((p, q) => {
      let d = ellipsoid(p, [0, 6, 25], [20, 21, 28]);
      d = smax(d, ellipsoid(p, [0, -6, 60], [19, 17, 16.5]), 6);
      d = smax(d, capsule(q, [11, -4, 70], [14.5, -4, 84], 6.6, 1.8), 4);
      d = smax(d, capsule(q, [8, -12, 28], [8, -17, 4], 6.4, 6), 4);
      d = smax(d, ellipsoid(q, [15, 9, 13], [10, 16, 14]), 5);
      d = smax(d, capsule(p, [8, 26, 6], [30, 14, 6], 5, 5), 4);
      return smax(d, capsule(p, [30, 14, 6], [31, -9, 5.5], 5, 4.2), 3);
    }, [-33, -33, -7], [43, 37, 91]);
    const face = all([...pair(2.6, [7.4, -21, 63]), ball(2.1, [0, -23, 57.5])]);
    return { main: body.subtract(face), accent: face, tolerance: T };
  },
  rabbit: () => {
    const body = sculpt((p, q) => {
      let d = ellipsoid(p, [0, 4, 23], [19, 21, 24]);
      d = smax(d, ellipsoid(p, [0, -7, 50], [15.5, 15.5, 14.5]), 6);
      d = smax(d, capsule(q, [6, -3, 60], [10.5, 3, 96], 4.6, 5.6), 4);
      d = smax(d, ellipsoid(q, [10.5, -14, 5], [7, 13, 6.4]), 4);
      return smax(d, ellipsoid(p, [0, 26, 14], [7, 7, 7]), 2);
    }, [-31, -36, -7], [33, 41, 107]);
    const face = all([...pair(2.3, [6.6, -20.6, 53]), ball(1.9, [0, -22.8, 48.5])]);
    return { main: body.subtract(face), accent: face, tolerance: T };
  },
  owl: () => {
    const body = sculpt((p, q) => {
      let d = ellipsoid(p, [0, 0, 33], [25, 21, 36]);
      d = smax(d, capsule(q, [13, -4, 60], [19, -5, 73], 6, 1.8), 6);
      d = smax(d, ellipsoid(q, [23.5, 3, 31], [6, 15, 23]), 4);
      return smax(d, ellipsoid(q, [8, -14, 2], [7, 10, 4.5]), 3);
    }, [-37, -31, -7], [39, 29, 83]);
    const eye = (x: number) => ball(8.2, [x, -13, 47], 40).subtract(ball(3.4, [x * 0.93, -22, 47]));
    const beak = Manifold.hull([ball(3.4, [0, -17.5, 41]), ball(1.4, [0, -23.5, 35.5])]);
    const face = all([eye(9), eye(-9), beak]);
    return { main: body.subtract(face), accent: face, tolerance: T };
  },
  penguin: () => {
    const body = sculpt((p, q) => {
      let d = ellipsoid(p, [0, 0, 35], [23, 20, 37]);
      d = smax(d, capsule(q, [20, 0, 46], [27, -3, 20], 5.4, 3.6), 4);
      return smax(d, ellipsoid(q, [9, -14, 2.5], [8, 12, 4.6]), 3);
    }, [-37, -33, -7], [39, 29, 79]);
    const belly = Manifold.sphere(1, 64).scale([15.5, 12, 27]).translate([0, -17, 28.3]);
    const beak = Manifold.hull([ball(3.6, [0, -14.5, 55.5]), ball(1.6, [0, -24.5, 53.5])]);
    const light = all([body.intersect(belly), beak, ...pair(2.4, [7, -13.4, 60])]);
    return { main: body.subtract(all([belly, beak, ...pair(2.4, [7, -13.4, 60])])), accent: light, tolerance: T };
  },
  turtle: () => {
    const shell = faceted([[11, 35], [20, 32], [30, 21], [35.5, 8]], 9).scale([0.92, 1.08, 1]);
    const body = sculpt((p, q) => {
      let d = ellipsoid(p, [0, 0, 10], [34, 38, 8]);
      d = smax(d, capsule(p, [0, -30, 13], [0, -47, 20], 8, 9.4), 5);
      d = smax(d, capsule(q, [22, -22, 9], [33, -31, 4], 7, 6), 4);
      d = smax(d, capsule(q, [20, 24, 8], [28, 34, 4], 6.6, 5.4), 4);
      return smax(d, capsule(p, [0, 36, 8], [0, 48, 5], 4, 1.8), 4);
    }, [-43, -61, -7], [45, 55, 37]);
    const eyes = all(pair(2, [5.4, -53.4, 23.4]));
    return { main: body.subtract(shell).subtract(eyes), accent: shell.add(eyes), tolerance: T };
  },
  octopus: () => {
    const body = sculpt((p) => {
      let d = ellipsoid(p, [0, 0, 42], [24, 23, 27]);
      const a = Math.atan2(p[1], p[0]), step = Math.PI / 4;
      const k = Math.round((a - step / 2) / step) * step + step / 2;
      const r = Math.hypot(p[0], p[1]);
      const q: V3 = [r * Math.cos(a - k), r * Math.sin(a - k), p[2]];
      d = smax(d, capsule(q, [10, 0, 24], [30, 0, 7], 8.8, 6.6), 8);
      return smax(d, capsule(q, [30, 0, 7], [47, 0, 9.5], 6.4, 3.6), 5);
    }, [-57.31, -56.73, -7.17], [59.2, 59.4, 77.3], 2.19);
    const eyes = all(pair(4.2, [9, -19.6, 42]).map((e) => e)).subtract(all(pair(1.7, [8.4, -24, 42.6])));
    return { main: body.subtract(eyes), accent: eyes, tolerance: T };
  },
  cactus: () => {
    const plant = level((p) => {
      const rib = 1.3 * Math.min(1, Math.hypot(p[0], p[1]) / 9) * Math.cos(10 * Math.atan2(p[1], p[0]));
      let d = capsule(p, [0, 0, 30], [0, 0, 84], 16.5, 14.5) + rib;
      d = smax(d, capsule(p, [10, 0, 52], [28, 0, 55], 7, 7), 3);
      d = smax(d, capsule(p, [28, 0, 55], [29, 0, 74], 7, 6.4), 3);
      d = smax(d, capsule(p, [-10, 0, 62], [-25, 0, 65], 6, 6), 3);
      return smax(d, capsule(p, [-25, 0, 65], [-26, 0, 78], 6, 5.6), 3);
    }, [-37.23, -24.61, 5.11], [41.2, 23.7, 105.3], 2.02).trimByPlane([0, 0, 1], 32.03);
    const pot = lathe([[0, 0], [21, 0], [22, 1.5], [26, 27], [29.5, 27], [30, 28], [30, 37], [29, 38], [25.4, 38], [24.6, 32], [0, 32]], 96);
    return { main: plant, accent: pot, tolerance: T };
  },
  mushroom: () => {
    const cap = lathe([[0, 38], [22, 34], [35, 35], [38, 39], [36, 50], [27, 62], [14, 69], [0, 71]], 96);
    const stem = lathe([[0, 0], [17, 0], [18.5, 2], [17, 10], [13, 22], [13, 40], [0, 42]], 72);
    const dots = all([[0, 0, 71, 8], [24, -10, 62, 7], [-10, -26, 60, 7.6], [-27, 8, 57, 7], [8, 27, 60, 7], [12, -34, 46, 5.6], [-33, -14, 45, 5.4], [35, 12, 46, 5]]
      .map(([x, y, z, r]) => ball(r, [x, y, z], 40))).intersect(lathe([[0, 30], [40, 30], [39, 39], [37, 51], [28, 63], [14, 70.2], [0, 72.2]], 96));
    return { main: stem.add(dots), accent: cap.subtract(stem).subtract(dots) };
  },
  elephant: () => {
    const body = sculpt((p, q) => {
      let d = ellipsoid(p, [0, 10, 34], [23, 28, 21]);
      d = smax(d, ellipsoid(p, [0, -20, 45], [16.5, 15, 16.5]), 7);
      d = smax(d, ellipsoid([q[0], q[1] - (q[0] - 14) * 0.35, q[2]], [22, -14, 46], [13, 4.4, 15]), 3);
      d = smax(d, capsule(q, [12.5, -4, 22], [13, -5, 3], 8.2, 8), 4);
      d = smax(d, capsule(q, [12.5, 25, 22], [13, 26, 3], 8.4, 8.2), 4);
      d = smax(d, capsule(p, [0, -32, 40], [0, -42, 22], 7, 5.4), 5);
      d = smax(d, capsule(p, [0, -42, 22], [0, -45, 8], 5.4, 4.6), 3);
      d = smax(d, capsule(p, [0, -45, 8], [0, -53, 5.4], 4.6, 4.2), 3);
      return smax(d, capsule(p, [0, 37, 36], [0, 42, 20], 3, 2.4), 3);
    }, [-43, -65, -7], [45, 53, 71], 2.1);
    const eyes = all(pair(2, [9.4, -31.6, 49]));
    return { main: body.subtract(eyes), accent: eyes, tolerance: T };
  },
  hedgehog: () => {
    const c: V3 = [0, 6, 19], r: V3 = [22, 28, 20];
    const body = sculpt((p, q) => {
      let d = ellipsoid(p, c, r);
      d = smax(d, capsule(p, [0, -16, 15], [0, -34, 12.5], 11.5, 3.6), 7);
      return smax(d, ellipsoid(q, [11, -12, 2.6], [5.4, 7, 4]), 3);
    }, [-31, -47, -7], [33, 43, 47]);
    const spikes: Solid[] = [];
    const n = 118;
    for (let i = 0; i < n; i++) {
      const z = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, s = Math.sqrt(1 - z * z);
      const u: V3 = [s * Math.cos(a), s * Math.sin(a), z];
      if (u[2] < 0.05 || u[1] < -0.45) continue;
      const k = [u[0] / r[0], u[1] / r[1], u[2] / r[2]], l = Math.hypot(...k);
      const tilt = (Math.acos(k[2] / l) * 180) / Math.PI, turn = (Math.atan2(k[1], k[0]) * 180) / Math.PI;
      spikes.push(Manifold.cylinder(11, 3.3, 0.9, 10).translate([0, 0, -2.4]).rotate([0, tilt, turn]).translate([c[0] + u[0] * r[0], c[1] + u[1] * r[1], c[2] + u[2] * r[2]]));
    }
    const coat = all(spikes);
    const face = all([...pair(1.9, [6, -24.4, 19.4]), ball(3, [0, -36.6, 13])]);
    return { main: body.subtract(coat).subtract(face), accent: coat.add(face), tolerance: T };
  },
};
