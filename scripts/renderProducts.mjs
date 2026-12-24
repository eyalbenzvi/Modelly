/**
 * Pre-renders the catalogue stills from the real STL files with the same code
 * that draws the studio (src/three/snapshot.ts), through the Vite dev server.
 *
 *   npm run renders            all products
 *   npm run renders -- whale   only some
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "vite";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const only = process.argv.slice(2);
const out = new URL("../public/renders/", import.meta.url);
mkdirSync(out, { recursive: true });

const server = await createServer({ server: { port: 5199 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const { PRODUCTS } = await server.ssrLoadModule("/src/data/products.ts");
const ids = PRODUCTS.map((p) => p.id).filter((id) => !only.length || only.includes(id));

async function batch(only) {
  if (!only.length) return 0;
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("page error:", e.message));
  page.on("console", (m) => m.type() === "error" && console.error("console:", m.text()));
  await page.route("**/blank", (r) => r.fulfill({ contentType: "text/html", body: "<html></html>" }));
  await page.goto("http://localhost:5199/blank");
const shots = await page.evaluate(async (only) => {
  const { PRODUCTS } = await import("/src/data/products.ts");
  const { analyzeModel, parseModel } = await import("/src/engine/geometry.ts");
  const { applyPurpose, BASE_CONFIG } = await import("/src/engine/simple.ts");
  const { snapshot } = await import("/src/three/snapshot.ts");
  const load = async (f) => (await parseModel(await (await fetch(`/models/${f}.stl`)).arrayBuffer(), `${f}.stl`)).mesh;
  const result = [];
  for (const p of PRODUCTS) {
    if (only.length && !only.includes(p.id)) continue;
    const model = analyzeModel(await load(p.id), p.accentBody ? await load(`${p.id}-accent`) : null, { designedPose: true });
    const config = applyPurpose({ ...BASE_CONFIG, color: p.color, accent: p.accent }, p.purpose, model.stats);
    const base = { mesh: model.mesh, accent: model.accent, config, size: 720, yaw: p.yaw };
    result.push([p.id, snapshot(base)], [`${p.id}-cut`, snapshot({ ...base, progress: 0.56 })]);
  }
  return result;
}, only);
for (const [id, url] of shots) writeFileSync(new URL(`${id}.webp`, out), Buffer.from(url.split(",")[1], "base64"));
return shots.length;
}
const lanes = 4;
const done = await Promise.all(Array.from({ length: lanes }, (_, k) => batch(ids.filter((_id, i) => i % lanes === k))));
console.log(`${done.reduce((a, b) => a + b, 0)} renders`);
await browser.close();
await server.close();
process.exit(0);
