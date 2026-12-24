/**
 * A printable object as a three.js group: body, optional accent body, and an
 * optional horizontal cut that shows walls and infill at the current layer.
 * Used by the studio viewer, the hero and the still renderer, so a thumbnail
 * is always the same object the customer configured.
 */
import * as THREE from "three";
import { swatch, TECHS } from "../data/materials";
import type { PrintConfig } from "../data/types";
import type { MeshData } from "@/lib/geometry/meshData";
import {
  applyLook, bodyGeometry, capMaterial, createFilament, disposeBody, setInfill, stencilMaterials,
  type BodyGeometry,
} from "./filament";

const DEG = Math.PI / 180;
/** Share of the height that takes the second colour on single-body models. */
export const BAND = 0.3;

export interface PrintBodyState {
  config: PrintConfig;
  /** Rotation of the print pose, or null for the natural pose. */
  rotation: { xDeg: number; yDeg: number; zDeg: number } | null;
  /** 0..1, how much of the height has been printed. */
  progress: number;
  overhang: boolean;
}

export class PrintBody {
  readonly group = new THREE.Group();
  readonly plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6);
  /** World-space size after scale and rotation, mm. */
  readonly size = new THREE.Vector3();
  private readonly pose = new THREE.Group();
  private readonly bodies: { geo: BodyGeometry; mat: ReturnType<typeof createFilament>; mesh: THREE.Mesh }[] = [];
  private readonly inset = { value: 1 };
  private readonly caps: { wall: ReturnType<typeof capMaterial>; infill: ReturnType<typeof capMaterial>; meshes: THREE.Object3D[]; planes: THREE.Mesh[] }[] = [];
  private readonly box = new THREE.Box3();
  private marks: THREE.Mesh | null = null;
  private markLines: THREE.LineSegments | null = null;
  private readonly markMaterial = new THREE.MeshBasicMaterial({ color: "#d3122a", side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
  private readonly lineMaterial = new THREE.LineBasicMaterial({ color: "#d3122a", depthTest: false, toneMapped: false });
  private readonly disposables: { dispose(): void }[] = [];

  constructor(mesh: MeshData, accent: MeshData | null) {
    this.group.add(this.pose);
    [mesh, accent].forEach((m, i) => {
      if (!m) return;
      const geo = bodyGeometry(m);
      const mat = createFilament();
      const body = new THREE.Mesh(geo.shaded, mat);
      body.castShadow = true;
      body.receiveShadow = true;
      this.pose.add(body);
      this.bodies.push({ geo, mat, mesh: body });
      this.box.union(geo.welded.boundingBox!);
      this.addCap(geo, i);
    });
  }

  get hasAccentBody() {
    return this.bodies.length > 1;
  }

  private addCap(geo: BodyGeometry, index: number) {
    const mats = stencilMaterials(this.plane, this.inset);
    const wall = capMaterial("wall");
    const infill = capMaterial("infill");
    const quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const meshes: THREE.Object3D[] = [];
    const planes: THREE.Mesh[] = [];
    const order = 1 + index;
    const pass = (list: THREE.Material[], cap: THREE.ShaderMaterial, at: number) => {
      for (const m of list) {
        const s = new THREE.Mesh(geo.welded, m);
        s.renderOrder = at;
        this.pose.add(s);
        meshes.push(s);
      }
      const p = new THREE.Mesh(quad, cap);
      p.renderOrder = at + 0.1;
      this.group.add(p);
      meshes.push(p);
      planes.push(p);
    };
    pass(mats.outer, wall, order);
    pass(mats.inner, infill, order + 0.3);
    this.caps.push({ wall, infill, meshes, planes });
    this.disposables.push(...mats.outer, ...mats.inner, wall, infill, quad);
  }

  update({ config, rotation, progress, overhang }: PrintBodyState) {
    const color = swatch(config.color);
    const accent = config.accent ? swatch(config.accent) : null;

    // STL is Z up, the scene is Y up.
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -90 * DEG);
    if (rotation) {
      q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rotation.xDeg * DEG, rotation.yDeg * DEG, rotation.zDeg * DEG, "XYZ")));
    }
    this.pose.quaternion.copy(q);
    this.pose.scale.setScalar(config.scale);
    this.pose.position.set(0, 0, 0);
    this.pose.updateMatrix();
    const placed = this.box.clone().applyMatrix4(this.pose.matrix);
    placed.getSize(this.size);
    const c = placed.getCenter(new THREE.Vector3());
    this.pose.position.set(-c.x, -placed.min.y, -c.z);

    const cut = progress < 0.999;
    const h = Math.max(0.4, this.size.y * progress);
    this.plane.constant = cut ? h : 1e6;
    const wallMm = TECHS[config.tech].parametric ? config.walls * 0.45 : 2.4;
    this.inset.value = wallMm / config.scale;

    this.bodies.forEach(({ mat, mesh }, i) => {
      const isAccent = i === 1;
      const s = isAccent && accent ? accent : color;
      applyLook(mat, { color: s.hex, finish: s.finish, tech: config.tech, layer: config.layer, smooth: config.smooth, primer: config.primer });
      const u = mat.userData.u;
      const band = !this.hasAccentBody && accent ? this.size.y * BAND : -1;
      u.uBand.value = band;
      if (accent) u.uBandColor.value.set(accent.hex);
      u.uOverhang.value = overhang ? 1 : 0;
      const planes = cut ? [this.plane] : null;
      if ((mat.clippingPlanes?.length ?? 0) !== (planes?.length ?? 0)) mat.needsUpdate = true;
      mat.clippingPlanes = planes;
      mat.clipShadows = true;
      mesh.renderOrder = 0;

      const cap = this.caps[i];
      for (const m of cap.meshes) m.visible = cut;
      for (const p of cap.planes) {
        p.scale.set(this.size.x * 1.1 + 2, 1, this.size.z * 1.1 + 2);
        p.position.y = h;
      }
      for (const m of [cap.wall, cap.infill]) {
        m.uniforms.uColor.value.set(s.hex);
        m.uniforms.uBand.value = band;
        if (accent) m.uniforms.uBandColor.value.set(accent.hex);
      }
      setInfill(cap.infill, config.pattern, config.infill, config.tech);
    });
  }

  /** Paint problem areas red: triangles (3 points each) and line segments, in file coordinates. */
  setMarks(triangles: Float32Array | null, lines: Float32Array | null) {
    this.marks?.geometry.dispose();
    this.markLines?.geometry.dispose();
    for (const m of [this.marks, this.markLines]) if (m) this.pose.remove(m);
    this.marks = this.markLines = null;
    const points = (a: Float32Array) => new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(a, 3));
    if (triangles?.length) {
      this.marks = new THREE.Mesh(points(triangles), this.markMaterial);
      this.marks.renderOrder = 5;
      this.pose.add(this.marks);
    }
    if (lines?.length) {
      // Edges hide inside the body, so they are drawn through it.
      this.markLines = new THREE.LineSegments(points(lines), this.lineMaterial);
      this.markLines.renderOrder = 6;
      this.pose.add(this.markLines);
    }
  }

  dispose() {
    this.setMarks(null, null);
    this.markMaterial.dispose();
    this.lineMaterial.dispose();
    for (const b of this.bodies) {
      disposeBody(b.geo);
      b.mat.dispose();
    }
    for (const d of this.disposables) d.dispose();
  }
}
