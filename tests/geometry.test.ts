import { crc32 } from "node:zlib";
import { describe, expect, it } from "vitest";
import { PRODUCTS } from "../src/data/products";
import { analyzeModel, ModelError, parseModel, rescaleModel } from "../src/engine/geometry";
import { box, bytes, product } from "./helpers";

const text = (s: string) => new TextEncoder().encode(s).buffer as ArrayBuffer;

/** Uncompressed zip, enough to carry a 3MF. */
function zip(name: string, content: string): ArrayBuffer {
  const n = Buffer.from(name), d = Buffer.from(content), crc = crc32(d);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(d.length, 18); local.writeUInt32LE(d.length, 22); local.writeUInt16LE(n.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(d.length, 20); central.writeUInt32LE(d.length, 24); central.writeUInt16LE(n.length, 28);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10);
  end.writeUInt32LE(46 + n.length, 12); end.writeUInt32LE(30 + n.length + d.length, 16);
  const all = Buffer.concat([local, n, d, central, n, end]);
  return all.buffer.slice(all.byteOffset, all.byteOffset + all.length) as ArrayBuffer;
}

describe("analysis", () => {
  it("measures a known box exactly", () => {
    const { stats } = analyzeModel(box(20, 30, 40));
    expect(stats.volumeMm3).toBeCloseTo(24000, 1);
    expect(stats.areaMm2).toBeCloseTo(5200, 1);
    expect(stats.dims).toEqual({ x: 20, y: 30, z: 40 });
    expect(stats.triangles).toBe(12);
    expect(stats.watertight).toBe(true);
    expect(stats.repairs).toEqual([]);
    expect(stats.thinMm).toBeCloseTo(20, 1);
    expect(stats.orientations.strength.dims.z).toBeCloseTo(20, 3);
  });

  it("closes a missing face and restores the volume", () => {
    const b = box(20, 20, 20);
    const { stats } = analyzeModel({ positions: b.positions, indices: b.indices.slice(6) });
    expect(stats.holes).toBe(1);
    expect(stats.watertight).toBe(true);
    expect(stats.volumeMm3).toBeCloseTo(8000, 1);
  });

  it("turns an inside-out mesh the right way", () => {
    const b = box(10, 10, 10);
    const { stats, mesh } = analyzeModel({ positions: b.positions, indices: b.indices.slice().reverse() });
    expect(stats.repairs.length).toBeGreaterThan(0);
    expect(mesh.indices.length).toBe(36);
    expect(stats.volumeMm3).toBeCloseTo(1000, 1);
  });

  it("asks about units when a model is implausibly small, and converts", () => {
    const small = analyzeModel(box(2, 2, 3));
    expect(small.stats.unitHint?.factor).toBe(25.4);
    const fixed = rescaleModel(small, 25.4);
    expect(fixed.stats.dims.z).toBeCloseTo(76.2, 2);
    expect(fixed.stats.unitHint).toBeNull();
  });
});

describe("files", () => {
  it("repairs the damaged OBJ sample", async () => {
    const { mesh, warnings } = await parseModel(bytes("sample-case.obj"), "sample-case.obj");
    const { stats } = analyzeModel(mesh, null, { warnings });
    expect(stats.holes).toBeGreaterThan(0);
    expect(stats.watertight).toBe(true);
    expect(stats.thinMm).toBeLessThan(0.9);
  });

  it("reads 3MF with its unit", async () => {
    const b = box(1, 2, 3);
    const v = [...Array(8).keys()].map((i) => `<vertex x="${b.positions[i * 3]}" y="${b.positions[i * 3 + 1]}" z="${b.positions[i * 3 + 2]}"/>`).join("");
    const t = [...Array(12).keys()].map((i) => `<triangle v1="${b.indices[i * 3]}" v2="${b.indices[i * 3 + 1]}" v3="${b.indices[i * 3 + 2]}"/>`).join("");
    const xml = `<?xml version="1.0"?><model unit="centimeter" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><object id="1" type="model"><mesh><vertices>${v}</vertices><triangles>${t}</triangles></mesh></object></resources><build><item objectid="1"/></build></model>`;
    const { mesh } = await parseModel(zip("3D/3dmodel.model", xml), "part.3mf");
    const { stats } = analyzeModel(mesh);
    expect(stats.dims.z).toBeCloseTo(30, 3);
    expect(stats.volumeMm3).toBeCloseTo(6000, 1);
  });

  it.each([["x.stl", "junk"], ["x.obj", "v 0 0 0"], ["x.3mf", "not a zip at all, really"], ["x.step", "ISO"]])(
    "refuses %s with a readable Hebrew message", async (name, content) => {
      const error = await parseModel(text(content), name).then(() => null, (e) => e);
      expect(error).toBeInstanceOf(ModelError);
      expect(error.message).toMatch(/[א-ת]/);
      expect(error.message).not.toContain("—");
    });
});

describe("catalogue", () => {
  it.each(PRODUCTS.map((p) => p.id))("%s is a printable solid", async (id) => {
    const { stats, accent } = await product(id);
    expect(stats.watertight).toBe(true);
    expect(stats.thinMm).toBeGreaterThan(0.9);
    expect(Boolean(accent)).toBe(PRODUCTS.find((p) => p.id === id)!.accentBody);
  });
});
