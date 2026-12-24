import { existsSync, readFileSync } from "node:fs";
import type { MeshData } from "@/lib/geometry/meshData";
import { productById } from "../src/data/products";
import { analyzeModel, parseModel } from "../src/engine/geometry";

const file = (name: string) => new URL(`../public/models/${name}`, import.meta.url);

export function bytes(name: string): ArrayBuffer {
  const b = readFileSync(file(name));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer;
}

export async function product(id: string) {
  const main = await parseModel(bytes(`${id}.stl`), `${id}.stl`);
  const accent = productById(id)!.accentBody && existsSync(file(`${id}-accent.stl`))
    ? (await parseModel(bytes(`${id}-accent.stl`), "a.stl")).mesh : null;
  return analyzeModel(main.mesh, accent, { designedPose: true });
}

/** Closed box with outward winding, corner at the origin. */
export function box(x: number, y: number, z: number): MeshData {
  const positions = new Float32Array([0, 0, 0, x, 0, 0, x, y, 0, 0, y, 0, 0, 0, z, x, 0, z, x, y, z, 0, y, z]);
  const indices = new Uint32Array([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
  return { positions, indices };
}
