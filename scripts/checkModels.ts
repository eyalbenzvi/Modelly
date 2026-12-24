/** Lists catalogue bodies that are not closed solids: `npx tsx scripts/checkModels.ts`. */
import { readdirSync, readFileSync } from "node:fs";
import { analyzeModel, parseModel } from "../src/engine/geometry";

const dir = new URL("../public/models/", import.meta.url);
let bad = 0;
for (const f of readdirSync(dir).filter((n) => n.endsWith(".stl"))) {
  const b = readFileSync(new URL(f, dir));
  const { mesh } = await parseModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, f);
  const { stats } = analyzeModel(mesh);
  if (stats.watertight && stats.repairs.length === 0 && (stats.thinMm > 0.9 || f.includes("-accent"))) continue;
  bad++;
  console.log(f, stats.watertight ? "closed" : `open ${stats.badEdges}`, `thin ${stats.thinMm.toFixed(2)}`, stats.repairs.join(", "));
}
console.log(bad ? `${bad} to look at` : "all closed");
