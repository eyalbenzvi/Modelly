/** Off-screen still renderer: cart thumbnails and the pre-rendered catalogue. */
import * as THREE from "three";
import type { MeshData } from "@/lib/geometry/meshData";
import type { PrintConfig } from "../data/types";
import { configureRenderer, contactTexture, keyLight, studioEnvironment } from "./filament";
import { PrintBody } from "./printBody";

let shared: THREE.WebGLRenderer | null = null;
function renderer(size: number) {
  if (!shared) {
    shared = new THREE.WebGLRenderer({ antialias: true, alpha: true, stencil: true, preserveDrawingBuffer: true });
    configureRenderer(shared);
  }
  shared.setPixelRatio(1);
  shared.setSize(size, size, false);
  return shared;
}

export interface SnapshotOptions {
  mesh: MeshData;
  accent: MeshData | null;
  config: PrintConfig;
  size: number;
  yaw?: number;
  progress?: number;
  type?: "image/webp" | "image/png";
}

export function snapshot({ mesh, accent, config, size, yaw = 0.5, progress = 1, type = "image/webp" }: SnapshotOptions): string {
  const gl = renderer(size);
  const scene = new THREE.Scene();
  scene.environment = studioEnvironment(gl);
  scene.environmentIntensity = 0.62;
  const body = new PrintBody(mesh, accent);
  // Catalogue shots frame every object the same, whatever its real size.
  body.update({ config: { ...config, scale: 1 }, rotation: null, progress: 1, overhang: false });
  const reach = Math.hypot(body.size.x, body.size.y, body.size.z);
  body.update({ config: { ...config, scale: 160 / reach, layer: config.layer * 1.25 }, rotation: null, progress, overhang: false });
  body.group.rotation.y = yaw;
  scene.add(body.group);

  scene.add(keyLight(170));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.ShadowMaterial({ opacity: 0.2, color: "#5a2410" }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.renderOrder = -2;
  scene.add(floor);
  const tex = contactTexture();
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.rotation.z = yaw;
  blob.scale.set(body.size.x * 1.5, body.size.z * 1.5, 1);
  blob.position.y = 0.1;
  blob.renderOrder = -1;
  scene.add(blob);

  const camera = new THREE.PerspectiveCamera(24, 1, 10, 2000);
  const target = new THREE.Vector3(0, body.size.y * 0.47, 0);
  camera.position.set(0, target.y + 165, 415);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  // Fit the turned bounding box to the frame.
  const box = new THREE.Box3(new THREE.Vector3(-body.size.x / 2, 0, -body.size.z / 2), new THREE.Vector3(body.size.x / 2, body.size.y, body.size.z / 2));
  let m = 0;
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).project(camera);
    m = Math.max(m, Math.abs(p.x), Math.abs(p.y));
  }
  camera.zoom = 0.8 / m;
  camera.updateProjectionMatrix();
  gl.setClearColor(0x000000, 0);
  gl.render(scene, camera);
  const url = gl.domElement.toDataURL(type, 0.86);
  body.dispose();
  tex.dispose();
  return url;
}
