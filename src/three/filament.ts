/**
 * The Modelly look: every surface shows the layers it will be printed in.
 *
 * World space is millimetres, Y up, plate at y = 0. Layer lines follow world
 * height, so a rotated print pose shows its real layer direction, and they get
 * finer or coarser with the chosen layer height (magnified to stay visible).
 */
import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { MeshData } from "@/lib/geometry/meshData";
import type { FinishId, InfillPattern, TechId } from "../data/types";

/** Layer lines are drawn this many times thicker than printed. */
export const LAYER_MAGNIFY = 7;

export interface Look {
  color: string;
  finish: FinishId;
  tech: TechId;
  layer: number;
  smooth?: boolean;
  primer?: boolean;
}

export interface FilamentUniforms {
  uPitch: { value: number };
  uAmp: { value: number };
  uGrain: { value: number };
  uBand: { value: number };
  uBandColor: { value: THREE.Color };
  uOverhang: { value: number };
}

export type FilamentMaterial = THREE.MeshPhysicalMaterial & { userData: { u: FilamentUniforms } };

export function createFilament(): FilamentMaterial {
  const u: FilamentUniforms = {
    uPitch: { value: 1.4 },
    uAmp: { value: 0.3 },
    uGrain: { value: 0 },
    uBand: { value: -1 },
    uBandColor: { value: new THREE.Color("#fff") },
    uOverhang: { value: 0 },
  };
  const m = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide });
  m.userData.u = u;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWorldP;\nvarying vec3 vWorldN;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvWorldP = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWorldN = mat3(modelMatrix) * objectNormal;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec3 vWorldP;
varying vec3 vWorldN;
uniform float uPitch, uAmp, uGrain, uBand, uOverhang;
uniform vec3 uBandColor;
float mdHash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
if (vWorldP.y < uBand) diffuseColor.rgb = uBandColor;
float mdL = vWorldP.y / uPitch;
float mdFw = fwidth(mdL);
float mdKeep = 1.0 - smoothstep(0.28, 0.7, mdFw);
float mdT = fract(mdL);
float mdSeam = smoothstep(0.0, 0.16 + mdFw, mdT) * smoothstep(1.0, 0.84 - mdFw, mdT);
diffuseColor.rgb *= mix(1.0, 0.8 + 0.2 * mdSeam, mdKeep * min(1.0, uAmp * 2.2));
if (uOverhang > 0.5) {
  float mdDown = -normalize(vWorldN).y * (gl_FrontFacing ? 1.0 : -1.0);
  float mdHot = smoothstep(0.69, 0.73, mdDown) * step(0.35, vWorldP.y);
  diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(0.8), 0.55), vec3(0.95, 0.12, 0.04), mdHot);
}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
vec3 mdUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
normal = normalize(normal + mdUp * (mdT * 2.0 - 1.0) * uAmp * mdKeep);
if (uGrain > 0.0) {
  vec3 mdQ = floor(vWorldP * 2.6);
  normal = normalize(normal + (vec3(mdHash(mdQ), mdHash(mdQ + 7.1), mdHash(mdQ + 3.7)) - 0.5) * uGrain);
}`);
  };
  return m as FilamentMaterial;
}

const PRIMER = "#b9b5b0";

export function applyLook(m: FilamentMaterial, look: Look): void {
  const u = m.userData.u;
  m.color.set(look.primer ? PRIMER : look.color);
  const powder = look.tech === "sls" || look.tech === "mjf";
  u.uPitch.value = Math.max(0.3, look.layer * LAYER_MAGNIFY);
  u.uAmp.value = powder ? 0.03 : look.tech === "sla" ? 0.05 : 0.34;
  if (look.smooth) u.uAmp.value *= 0.2;
  u.uGrain.value = powder ? (look.smooth ? 0.05 : 0.2) : 0;

  m.metalness = 0;
  m.clearcoat = 0;
  m.sheen = 0;
  m.transparent = false;
  m.opacity = 1;
  m.depthWrite = true;
  m.envMapIntensity = 1;
  if (look.primer) m.roughness = 0.9;
  else if (look.finish === "silk") {
    m.roughness = 0.3;
    m.metalness = 0.45;
    m.clearcoat = 0.35;
    m.clearcoatRoughness = 0.35;
    m.envMapIntensity = 1.35;
  } else if (look.finish === "translucent") {
    m.roughness = 0.16;
    m.clearcoat = 0.7;
    m.clearcoatRoughness = 0.18;
    m.transparent = true;
    m.opacity = 0.74;
  } else if (look.finish === "industrial") {
    m.roughness = powder ? 0.95 : 0.5;
  } else {
    m.roughness = 0.82;
    m.sheen = 0.25;
    m.sheenRoughness = 0.6;
    m.sheenColor.set("#ffffff");
  }
  if (look.tech === "sla" && !look.primer) {
    m.roughness = Math.min(m.roughness, 0.32);
    m.clearcoat = Math.max(m.clearcoat, 0.3);
  }
  if (look.smooth) m.roughness = Math.max(0.2, m.roughness - 0.35);
}

/** Two geometries per body: creased for shading, welded for the cut view. */
export interface BodyGeometry {
  shaded: THREE.BufferGeometry;
  welded: THREE.BufferGeometry;
}

export function bodyGeometry(mesh: MeshData): BodyGeometry {
  const welded = new THREE.BufferGeometry();
  welded.setAttribute("position", new THREE.BufferAttribute(mesh.positions, 3));
  welded.setIndex(new THREE.BufferAttribute(mesh.indices, 1));
  welded.computeVertexNormals();
  welded.computeBoundingBox();
  // Creasing explodes the index; past this size plain normals look the same.
  const shaded = mesh.indices.length / 3 > 400_000 ? welded : toCreasedNormals(welded, 0.4);
  shaded.computeBoundingBox();
  return { shaded, welded };
}

export const disposeBody = (b: BodyGeometry) => {
  b.shaded.dispose();
  b.welded.dispose();
};

// ------------------------------------------------------------- cut section

/** Stencil passes that mark where the plane is inside a body. */
export function stencilMaterials(plane: THREE.Plane, inset: { value: number }) {
  const make = (side: THREE.Side, op: THREE.StencilOp, useInset: boolean) => {
    const m = new THREE.MeshBasicMaterial({ side, colorWrite: false, depthWrite: false, depthTest: false });
    m.clippingPlanes = [plane];
    m.stencilWrite = true;
    m.stencilFunc = THREE.AlwaysStencilFunc;
    m.stencilFail = op;
    m.stencilZFail = op;
    m.stencilZPass = op;
    if (useInset) {
      m.onBeforeCompile = (s) => {
        s.uniforms.uInset = inset;
        s.vertexShader = s.vertexShader
          .replace("#include <common>", "#include <common>\nuniform float uInset;")
          .replace("#include <begin_vertex>", "vec3 transformed = position - normal * uInset;");
      };
      m.customProgramCacheKey = () => "inset";
    }
    return m;
  };
  return {
    outer: [make(THREE.BackSide, THREE.IncrementWrapStencilOp, false), make(THREE.FrontSide, THREE.DecrementWrapStencilOp, false)],
    inner: [make(THREE.BackSide, THREE.IncrementWrapStencilOp, true), make(THREE.FrontSide, THREE.DecrementWrapStencilOp, true)],
  };
}

const PATTERN_INDEX: Record<InfillPattern, number> = { gyroid: 0, grid: 1, honeycomb: 2 };

export function capMaterial(kind: "wall" | "infill") {
  const uniforms = {
    uColor: { value: new THREE.Color() },
    uBand: { value: -1 },
    uBandColor: { value: new THREE.Color() },
    uPattern: { value: 0 },
    uCell: { value: 6 },
    uSolid: { value: 0 },
  };
  const m = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: "varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `
varying vec3 vP;
uniform vec3 uColor, uBandColor;
uniform float uBand, uPattern, uCell, uSolid;
float line(float d, float w){ float f = fwidth(d); return 1.0 - smoothstep(w - f, w + f, abs(d)); }
float hex(vec2 p){ vec2 s = vec2(1.0, 1.7320508); vec2 h = s * 0.5; vec2 a = mod(p, s) - h; vec2 b = mod(p - h, s) - h; vec2 g = dot(a,a) < dot(b,b) ? a : b; g = abs(g); return 0.5 - max(dot(g, normalize(s)), g.x); }
void main(){
  vec3 base = vP.y < uBand ? uBandColor : uColor;
  ${kind === "wall" ? "gl_FragColor = vec4(mix(base, vec3(1.0), 0.1), 1.0);" : `
  float k = 1.0;
  if (uSolid < 0.5) {
    if (uPattern < 0.5) { vec3 q = vP * 6.2831853 / (uCell * 2.0); float g = sin(q.x)*cos(q.z) + sin(q.z)*cos(q.y) + sin(q.y)*cos(q.x); k = line(g, 0.42 * 6.0 / uCell); }
    else if (uPattern < 1.5) { vec2 q = mat2(0.7071,-0.7071,0.7071,0.7071) * vP.xz; vec2 g = abs(fract(q / uCell) - 0.5) * uCell; k = max(line(g.x, 0.34), line(g.y, 0.34)); }
    else { k = 1.0 - smoothstep(0.34/uCell, 0.34/uCell + fwidth(hex(vP.xz / uCell)) + 0.01, hex(vP.xz / uCell)); }
  }
  gl_FragColor = vec4(mix(base * 0.42, mix(base, vec3(1.0), 0.28), k), 1.0);`}
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    side: THREE.DoubleSide,
  });
  m.stencilWrite = true;
  m.stencilRef = kind === "wall" ? 0 : 1;
  m.stencilFunc = kind === "wall" ? THREE.NotEqualStencilFunc : THREE.EqualStencilFunc;
  m.stencilFail = THREE.ZeroStencilOp;
  m.stencilZFail = THREE.ZeroStencilOp;
  m.stencilZPass = THREE.ZeroStencilOp;
  if (kind === "infill") {
    m.polygonOffset = true;
    m.polygonOffsetFactor = -1;
    m.polygonOffsetUnits = -2;
  }
  return m;
}
export type CapMaterial = ReturnType<typeof capMaterial>;

export function setInfill(m: CapMaterial, pattern: InfillPattern, percent: number, tech: TechId) {
  const pct = tech === "fdm" ? percent : 12;
  m.uniforms.uPattern.value = PATTERN_INDEX[tech === "fdm" ? pattern : "grid"];
  m.uniforms.uSolid.value = pct >= 96 ? 1 : 0;
  m.uniforms.uCell.value = Math.min(40, Math.max(1.6, 95 / Math.max(pct, 2)));
}

// ---------------------------------------------------------------- lighting

let envCache: { renderer: THREE.WebGLRenderer; texture: THREE.Texture } | null = null;

/** A small photo studio: one big warm softbox, a cool fill, a peach floor. */
export function studioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  if (envCache?.renderer === renderer) return envCache.texture;
  const scene = new THREE.Scene();
  const room = new THREE.Mesh(
    new THREE.BoxGeometry(20, 12, 20),
    new THREE.MeshBasicMaterial({ color: new THREE.Color("#c9bdb6"), side: THREE.BackSide }),
  );
  scene.add(room);
  const panel = (color: string, power: number, size: [number, number], pos: [number, number, number]) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    p.position.set(...pos);
    p.lookAt(0, 0, 0);
    scene.add(p);
  };
  panel("#fff3e6", 9, [7, 6], [-6, 5, 5]);
  panel("#dfeaff", 3.2, [3, 8], [9, 2, 1]);
  panel("#ffffff", 5, [8, 3], [1, 5.8, -3]);
  panel("#ffb999", 1.1, [18, 18], [0, -5.9, 0]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(scene, 0.035).texture;
  pmrem.dispose();
  envCache = { renderer, texture };
  return texture;
}

export function configureRenderer(gl: THREE.WebGLRenderer) {
  gl.localClippingEnabled = true;
  gl.toneMapping = THREE.NeutralToneMapping;
  gl.toneMappingExposure = 0.92;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFShadowMap;
}

export function keyLight(size: number): THREE.DirectionalLight {
  const l = new THREE.DirectionalLight("#fff1e2", 2.1);
  l.position.set(-size * 0.9, size * 1.5, size * 0.9);
  l.castShadow = true;
  l.shadow.mapSize.set(2048, 2048);
  const c = l.shadow.camera;
  c.left = c.bottom = -size * 1.3;
  c.right = c.top = size * 1.3;
  c.near = 1;
  c.far = size * 5;
  l.shadow.radius = 7;
  l.shadow.bias = -0.0006;
  l.shadow.normalBias = 0.35;
  return l;
}

/** Soft dark pool under the object, cheaper than ambient occlusion. */
export function contactTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(128, 128, 20, 128, 128, 128);
  r.addColorStop(0, "rgba(60,25,10,.46)");
  r.addColorStop(0.55, "rgba(60,25,10,.15)");
  r.addColorStop(1, "rgba(60,25,10,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
