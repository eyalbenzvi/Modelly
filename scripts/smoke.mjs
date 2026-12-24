/* global document, innerHeight */
/**
 * Walks the built site in a real browser: `npm run build && npm run smoke`.
 * Starts its own preview unless SMOKE_URL points at a running (or live) site.
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { crc32 } from "node:zlib";
import { readFileSync } from "node:fs";

const load = () => {
  try {
    return createRequire(import.meta.url)("playwright");
  } catch {
    return createRequire(execSync("npm root -g").toString().trim() + "/x.js")("playwright");
  }
};
const { chromium } = load();

let base = process.env.SMOKE_URL;
let server;
if (!base) {
  base = "http://localhost:4199/Modelly/";
  server = spawn("node", ["node_modules/vite/bin/vite.js", "preview", "--port", "4199", "--strictPort"], { stdio: ["ignore", "ignore", "inherit"] });
  let up = false;
  for (let i = 0; i < 40 && !up && server.exitCode === null; i++) {
    up = await fetch(base).then((r) => r.ok, () => false);
    if (!up) await new Promise((r) => setTimeout(r, 250));
  }
  if (!up) {
    console.error("The preview did not start. Stop any other preview, or point SMOKE_URL at it.");
    server.kill();
    process.exit(1);
  }
}

/** Uncompressed zip, enough for a 3MF fixture. */
function zip(files) {
  const parts = [], central = [];
  let at = 0;
  for (const [name, text] of files) {
    const n = Buffer.from(name), d = Buffer.from(text);
    const head = Buffer.alloc(26);
    head.writeUInt16LE(20, 0); head.writeUInt32LE(crc32(d), 10); head.writeUInt32LE(d.length, 14); head.writeUInt32LE(d.length, 18); head.writeUInt16LE(n.length, 22);
    parts.push(Buffer.from("PK\x03\x04"), head, n, d);
    const c = Buffer.alloc(14);
    c.writeUInt32LE(at, 10);
    central.push(Buffer.from("PK\x01\x02\x14\x00"), head, c, n);
    at += 30 + n.length + d.length;
  }
  const dir = Buffer.concat(central), end = Buffer.alloc(18);
  end.writeUInt16LE(files.length, 4); end.writeUInt16LE(files.length, 6); end.writeUInt32LE(dir.length, 8); end.writeUInt32LE(at, 12);
  return Buffer.concat([...parts, dir, Buffer.from("PK\x05\x06"), end]);
}
const V = [[0, 0, 0], [20, 0, 0], [20, 20, 0], [0, 20, 0], [0, 0, 20], [20, 0, 20], [20, 20, 20], [0, 20, 20]];
const T = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]];
const obj = V.map((v) => `v ${v.join(" ")}`).join("\n") + "\n" + T.map((t) => `f ${t.map((i) => i + 1).join(" ")}`).join("\n");
const model3mf = `<?xml version="1.0"?><model unit="millimeter" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><object id="1" type="model"><mesh><vertices>${V.map((v) => `<vertex x="${v[0]}" y="${v[1]}" z="${v[2]}"/>`).join("")}</vertices><triangles>${T.map((t) => `<triangle v1="${t[0]}" v2="${t[1]}" v3="${t[2]}"/>`).join("")}</triangles></mesh></object></resources><build><item objectid="1"/></build></model>`;

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let failed = 0;
const check = (name, ok, extra = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : ` ${extra}`}`);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function scenario(name, run, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 860 }, permissions: ["clipboard-read", "clipboard-write"], ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 200)));
  const go = (path) => page.goto(`${base}#${path}`);
  const total = async () => Number((await page.locator(".buy-total").innerText()).replace(/[^\d.]/g, ""));
  const mode = (i) => page.locator(".mode label").nth(i).click();
  try {
    await run({ page, go, total, mode, context });
    check(`${name}: no page errors`, errors.length === 0, errors.join(" | "));
  } catch (e) {
    check(name, false, e.message.split("\n").slice(0, 3).join(" ") + errors.join(" | "));
  }
  await context.close();
}

const upload = (ext, buffer, volume) =>
  scenario(`upload ${ext}`, async ({ page, go, total, mode }) => {
    await go("/upload");
    await page.setInputFiles("input[type=file]", { name: `cube.${ext}`, mimeType: "application/octet-stream", buffer });
    await page.waitForSelector(".purposes");
    await mode(1);
    const read = await page.locator(".readout").innerText();
    check(`${ext} measured`, read.includes(volume), read.replace(/\n/g, " "));
    check(`${ext} priced`, (await total()) > 0);
    await page.reload();
    await page.waitForSelector(".readout");
    check(`${ext} survives a reload`, (await page.locator("h1").innerText()).includes("cube"));
  });

const stages = [
  () => Promise.all([
    upload("obj", Buffer.from(obj), "8.0"),
    upload("3mf", zip([["[Content_Types].xml", "<Types/>"], ["3D/3dmodel.model", model3mf]]), "8.0"),
    scenario("broken file", async ({ page, go }) => {
      await go("/upload");
      await page.setInputFiles("input[type=file]", { name: "bad.stl", mimeType: "model/stl", buffer: Buffer.from("not a mesh") });
      await page.waitForSelector("[role=alert]");
      check("a broken file explains itself", (await page.locator("[role=alert] li").count()) > 0);
      await page.setInputFiles("input[type=file]", { name: "part.step", mimeType: "application/octet-stream", buffer: Buffer.from("ISO-10303") });
      await page.waitForFunction(() => document.querySelector("[role=alert]")?.textContent.includes("STEP"));
      check("a CAD file is told how to export", true);
    }),
    scenario("checkup", async ({ page, go, total }) => {
      const put = async (name, k) => {
        await go("/upload");
        const text = V.map((v) => `v ${v.map((n, i) => (n / 20) * k[i]).join(" ")}`).join("\n") + "\n" + T.map((t) => `f ${t.map((i) => i + 1).join(" ")}`).join("\n");
        await page.setInputFiles("input[type=file]", { name, mimeType: "application/octet-stream", buffer: Buffer.from(text) });
        await page.waitForSelector(".checkup");
      };
      const buy = page.locator(".buy .big");
      await put("tiny.obj", [2, 2, 2]);
      check("unknown units block the order", await buy.isDisabled());
      await page.locator(".fix").first().click();
      await page.waitForSelector(".checkup.ok");
      check("choosing a size unblocks it", await buy.isEnabled());
      await page.click(".toast button");
      await page.waitForSelector(".checkup.stop");
      check("the size choice can be undone", await buy.isDisabled());
      await put("thin.obj", [60, 60, 0.3]);
      check("walls too thin block the order", await buy.isDisabled());
      await page.click("text=להראות לי איפה");
      check("the thin walls are marked", await page.locator(".stage-mark").isVisible());
      const offered = Number((await page.locator(".fix .num").first().innerText()).replace(/[^\d.]/g, ""));
      await page.locator(".fix").first().click();
      await page.waitForSelector(".issue.stop", { state: "detached" });
      check("the first fix solves it at the price shown", (await buy.isEnabled()) && Math.abs((await total()) - offered) < 0.06, `${offered} vs ${await total()}`);
      await put("fragile.obj", [60, 60, 0.6]);
      check("a warning does not block", await buy.isEnabled());
      await page.locator(".fix.keep").click();
      check("a warning can be accepted", (await page.locator(".checkup.ok").count()) === 1);
    }),
    scenario("catalogue", async ({ page, go }) => {
      await go("/catalog");
      await page.locator("input[type=search]").pressSequentially("מעמד מקדחים", { delay: 15 });
      check("fast typing keeps every letter", (await page.inputValue("input[type=search]")) === "מעמד מקדחים");
      await wait(500);
      check("and survives the address update", (await page.inputValue("input[type=search]")) === "מעמד מקדחים");
      check("search finds the drill stand", (await page.locator('.card[href="#/studio/drillstand"]').count()) === 1);
      await page.fill("input[type=search]", "קרוקודיל");
      await page.waitForSelector(".none");
      check("an empty search says so", (await page.locator(".card").count()) === 0);
      await page.click("text=לנקות את החיפוש");
      await page.locator(".filters button", { hasText: "כלי עבודה" }).click();
      await page.waitForURL(/cat=tools/);
      await wait(200);
      check("tools category is stocked", (await page.locator(".card").count()) >= 17);
      await page.selectOption("select", "cheap");
      await page.waitForURL(/sort=cheap/);
      await wait(200);
      const prices = (await page.locator(".card-foot > span:first-child").allInnerTexts()).map((t) => Number(t.replace(/[^\d]/g, "")));
      check("sorting by price works", prices.every((p, i) => !i || p >= prices[i - 1]), prices.join());
    }),
  ]),
  () => Promise.all([
    upload("stl", readFileSync("public/models/sample-gear.stl"), "cm³"),
    scenario("modes stay in sync", async ({ page, go, total, mode }) => {
      await go("/studio/hook");
      await page.waitForSelector(".purposes");
      await page.locator(".purpose").nth(2).click();
      const simple = await total();
      await mode(1);
      check("Pro shows the same price", (await total()) === simple);
      check("purpose became ASA", await page.locator(".material", { hasText: "ASA" }).locator("input").isChecked());
      const infill = page.getByRole("slider", { name: "אחוז מילוי" });
      check("purpose set 45% infill", (await infill.inputValue()) === "45");
      await infill.fill("80");
      const custom = await total();
      check("infill changes the price", custom > simple, `${custom} vs ${simple}`);
      await mode(0);
      check("Simple keeps the custom config", (await total()) === custom && (await page.locator(".controls .notice").count()) === 1);
      await page.reload();
      await page.waitForSelector(".purposes");
      check("config survives a reload", (await total()) === custom);
    }),
    scenario("share link", async ({ page, go, total, mode, context }) => {
      await go("/studio/knob");
      await page.waitForSelector(".purposes");
      await mode(1);
      await page.locator(".tech").nth(3).click();
      const price = await total();
      await page.click("text=העתקת קישור");
      const link = await page.evaluate(() => navigator.clipboard.readText());
      const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "JSON" }).click()]);
      const doc = JSON.parse(readFileSync(await file.path(), "utf8"));
      check("JSON matches the screen", doc.price.total === price && doc.config.tech === "mjf", JSON.stringify(doc.price.total));
      const other = await context.browser().newContext();
      const p2 = await other.newPage();
      await p2.goto(link);
      await p2.waitForSelector(".purposes", { timeout: 20000 });
      check("link reopens the same order", Number((await p2.locator(".buy-total").innerText()).replace(/[^\d.]/g, "")) === price);
      await other.close();
    }),
  ]),
  () => Promise.all([
    scenario("gauge", async ({ page, go }) => {
      await go("/studio/vase");
      await page.waitForSelector(".stage-canvas canvas");
      await wait(4000);
      const box = await page.locator(".stage-canvas canvas").boundingBox();
      const before = await page.locator(".size-value").innerText();
      // find the gauge by its cursor, then pull it down
      let spot = null;
      for (let y = 0.1; y < 0.9 && !spot; y += 0.03)
        for (let x = 0.08; x < 0.6 && !spot; x += 0.03) {
          const at = [box.x + box.width * x, box.y + box.height * y];
          await page.mouse.move(...at);
          if (await page.evaluate(() => document.querySelector(".stage-canvas canvas").style.cursor === "ns-resize")) spot = at;
        }
      check("gauge is reachable", !!spot);
      if (!spot) return;
      await page.mouse.down();
      await page.mouse.move(spot[0], spot[1] + 40, { steps: 4 });
      await page.mouse.up();
      await wait(500);
      const after = await page.locator(".size-value").innerText();
      check("dragging it changes the height", Number(after) < Number(before), `${before} -> ${after}`);
    }),
    scenario("buy", async ({ page, go }) => {
      await go("/studio/whale");
      await page.waitForSelector(".purposes");
      await page.click("text=הוספה לסל");
      await go("/cart");
      const grand = async () => Number((await page.locator(".grand td").innerText()).replace(/[^\d.]/g, ""));
      const full = await grand();
      await page.fill("#coupon", "nope");
      await page.click(".coupon button");
      check("bad coupon is refused", await page.locator(".coupon [role=alert]").isVisible());
      await page.fill("#coupon", "modelly10");
      await page.click(".coupon button");
      await page.waitForSelector(".coupon-on");
      check("coupon lowers the total", (await grand()) < full);
      const discounted = await grand();
      await page.locator(".line .stepper button, .line-end button").first().click();
      check("quantity updates the total", (await grand()) !== discounted);
      await page.locator(".color-btn").first().click();
      await page.locator(".swatch-row button").nth(3).click();
      check("colour changes in the cart", (await page.locator(".swatch-row button").nth(3).getAttribute("aria-pressed")) === "true");
      await go("/checkout");
      await page.click("text=למלא לדוגמה");
      await page.click("button[type=submit].big");
      await page.waitForURL(/orders\//);
      const id = page.url().split("/").pop();
      await go("/orders");
      check("order is listed", (await page.locator(`.orders a[href="#/orders/${id}"]`).count()) === 1);
    }, { reducedMotion: "reduce" }),
    scenario("phone", async ({ page, go }) => {
      for (const path of ["/", "/catalog", "/catalog?cat=tools", "/studio/dino", "/upload", "/cart", "/orders"]) {
        await go(path);
        await wait(700);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        check(`no sideways scroll at 360px on ${path}`, over <= 0, `${over}px`);
      }
      await go("/studio/dino");
      await page.waitForSelector(".purposes");
      const seen = async () => page.locator(".buy .big").evaluate((b) => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
      const top = await seen();
      await page.mouse.wheel(0, 700);
      await wait(400);
      check("add to cart stays on screen", top && (await seen()));
    }, { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }),
  ]),
];
const only = process.argv[2];
for (const [i, stage] of stages.entries()) if (!only || Number(only) === i + 1) await stage();
await browser.close();
server?.kill();
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
