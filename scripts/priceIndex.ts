/** Writes the "from" prices shown on catalogue cards, from the real engine. */
import { readFileSync, writeFileSync } from "node:fs";
import { PRODUCTS } from "../src/data/products";
import { analyzeModel, parseModel } from "../src/engine/geometry";
import { quote } from "../src/engine/pricing";
import { applyPurpose, BASE_CONFIG, PURPOSES } from "../src/engine/simple";

const read = async (name: string) => {
  const b = readFileSync(new URL(`../public/models/${name}.stl`, import.meta.url));
  return (await parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, `${name}.stl`)).mesh;
};
const out: Record<string, { from: number; dims: number[] }> = {};
for (const p of PRODUCTS) {
  const { stats } = analyzeModel(await read(p.id), p.accentBody ? await read(`${p.id}-accent`) : null, { designedPose: true });
  // The lowest price the studio itself offers: smallest size, cheapest purpose.
  const start = { ...BASE_CONFIG, scale: p.fixedFit ? 1 : p.sizes.s, color: p.color, accent: p.accent };
  const from = Math.min(...PURPOSES.map((u) => quote(stats, applyPurpose(start, u.id, stats)).total));
  out[p.id] = { from: Math.ceil(from), dims: [stats.dims.x, stats.dims.y, stats.dims.z].map(Math.round) };
}
writeFileSync(new URL("../src/data/prices.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
console.log(out);
