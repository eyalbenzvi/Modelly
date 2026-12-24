/** Home page scene: a vase being printed, with finished pieces around it. */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { LoadedModel } from "../engine/geometry";
import { applyPurpose, BASE_CONFIG } from "../engine/simple";
import type { PrintConfig, PurposeId } from "../data/types";
import { configureRenderer } from "./filament";
import { Gauge } from "./Gauge";
import { PrintBody } from "./printBody";
import { Plate, SoftShadow, StudioLight } from "./Studio3D";

export type HeroModels = Record<"vase" | "dino" | "planter" | "knob" | "whale", LoadedModel>;

const look = (m: LoadedModel, purpose: PurposeId, color: string, accent: string | null, scale: number): PrintConfig => ({
  ...applyPurpose({ ...BASE_CONFIG, scale, color, accent }, purpose, m.stats),
  layer: 0.24,
});

function Finished({ model, config, at, yaw }: { model: LoadedModel; config: PrintConfig; at: [number, number]; yaw: number }) {
  const body = useMemo(() => {
    const b = new PrintBody(model.mesh, model.accent);
    b.update({ config, rotation: null, progress: 1, overhang: false });
    return b;
  }, [model, config]);
  useEffect(() => () => body.dispose(), [body]);
  return (
    <group position={[at[0], 0, at[1]]} rotation-y={yaw}>
      <SoftShadow x={body.size.x} z={body.size.z} />
      <primitive object={body.group} />
    </group>
  );
}

/** Radius of the vase wall per angle and height, read from its real mesh. */
function wallTable(model: LoadedModel, scale: number, bins = 40) {
  const p = model.mesh.positions;
  const max = new Float32Array(bins + 1);
  for (let i = 0; i < p.length; i += 3) {
    const b = Math.round((p[i + 2] / model.stats.dims.z) * bins);
    if (b >= 0 && b <= bins) max[b] = Math.max(max[b], Math.hypot(p[i], p[i + 1]));
  }
  for (let i = 1; i <= bins; i++) if (max[i] === 0) max[i] = max[i - 1];
  return (t: number) => {
    const f = Math.min(1, Math.max(0, t)) * bins;
    const i = Math.min(bins - 1, Math.floor(f));
    return (max[i] + (max[i + 1] - max[i]) * (f - i) - 3) * scale;
  };
}

function Nozzle({ innerRef }: { innerRef: React.RefObject<THREE.Group | null> }) {
  return (
    <group ref={innerRef}>
      <mesh position-y={4} castShadow>
        <cylinderGeometry args={[5.4, 1.1, 8, 24]} />
        <meshStandardMaterial color="#d9a441" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position-y={12.5} castShadow>
        <boxGeometry args={[21, 9, 16]} />
        <meshStandardMaterial color="#4a3d38" metalness={0.3} roughness={0.5} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position-y={20 + i * 4.4} castShadow>
          <cylinderGeometry args={[10, 10, 2.6, 36]} />
          <meshStandardMaterial color="#cfcac6" metalness={0.8} roughness={0.35} />
        </mesh>
      ))}
      <mesh position-y={30}>
        <cylinderGeometry args={[4.4, 4.4, 24, 24]} />
        <meshStandardMaterial color="#9d9793" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh position-y={78}>
        <cylinderGeometry args={[1.9, 1.9, 76, 12]} />
        <meshStandardMaterial color="#7db4da" roughness={0.6} />
      </mesh>
    </group>
  );
}

const VASE_SCALE = 1.05;

function Scene({ models, still, onLayer }: { models: HeroModels; still: boolean; onLayer: (t: number) => void }) {
  const { camera, size, invalidate } = useThree();
  const [progress, setProgress] = useState(still ? 0.62 : 0.46);
  const [auto, setAuto] = useState(!still);
  const nozzle = useRef<THREE.Group>(null);
  const vase = useMemo(() => new PrintBody(models.vase.mesh, null), [models]);
  useEffect(() => () => vase.dispose(), [vase]);
  const cfg = useMemo(() => ({
    vase: look(models.vase, "decor", "sky", null, VASE_SCALE),
    dino: look(models.dino, "decor", "pine", "extruder", 1.02),
    planter: look(models.planter, "decor", "terracotta", "chalk", 0.84),
    knob: look(models.knob, "strong", "black", "red", 1.1),
    whale: look(models.whale, "decor", "mustard", "chalk", 0.72),
  }), [models]);
  const wall = useMemo(() => wallTable(models.vase, VASE_SCALE), [models]);
  useMemo(() => vase.update({ config: cfg.vase, rotation: null, progress, overhang: false }), [vase, cfg, progress]);
  const H = vase.size.y;

  useEffect(() => onLayer(progress), [progress, onLayer]);
  useEffect(() => {
    const wide = size.width / size.height > 1.25;
    const d = wide ? 800 : 780;
    camera.position.set(d * 0.13, d * 0.36, d);
    camera.lookAt(2, wide ? 78 : 84, 0);
    // The canvas spans the whole hero; the text owns its right third.
    if (wide) (camera as THREE.PerspectiveCamera).setViewOffset(size.width, size.height, size.width * 0.185, 0, size.width, size.height);
    else (camera as THREE.PerspectiveCamera).clearViewOffset();
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size, invalidate]);

  const clock = useRef(0);
  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05);
    if (auto && progress < 1) setProgress((p) => Math.min(1, p + step * 0.022));
    clock.current += step;
    if (!nozzle.current) return;
    if (progress >= 0.999) {
      nozzle.current.position.lerp(new THREE.Vector3(0, H + 34, 0), 0.08);
      if (nozzle.current.position.y < H + 33) invalidate();
      return;
    }
    const a = still ? 0.9 : clock.current * 2.3;
    const r = wall(progress);
    nozzle.current.position.set(Math.cos(a) * r, H * progress + 0.4, Math.sin(a) * r);
  });

  return (
    <>
      <StudioLight size={260} />
      <Plate radius={300} />
      <SoftShadow x={vase.size.x} z={vase.size.z} />
      <primitive object={vase.group} />
      <Nozzle innerRef={nozzle} />
      <Gauge
        height={H * progress}
        label={(H * progress).toFixed(1)}
        size={1.25}
        offset={82}
        beamTop={H + 52}
        onDrag={(y) => {
          setAuto(false);
          setProgress(Math.min(1, Math.max(0.04, y / H)));
        }}
      />
      <Finished model={models.planter} config={cfg.planter} at={[128, -58]} yaw={0.3} />
      <Finished model={models.dino} config={cfg.dino} at={[112, 66]} yaw={0.42} />
      <Finished model={models.whale} config={cfg.whale} at={[-96, 92]} yaw={0.6} />
      <Finished model={models.knob} config={cfg.knob} at={[12, 98]} yaw={0.5} />
    </>
  );
}

export default function Hero3D({ models, still, onLayer }: { models: HeroModels; still: boolean; onLayer: (t: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    if (host.current) io.observe(host.current);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={host} className="hero3d">
      <Canvas
        frameloop={still ? "demand" : visible ? "always" : "never"}
        dpr={[1, 1.75]}
        camera={{ fov: 24, near: 20, far: 3000 }}
        gl={{ antialias: true, stencil: true, alpha: true }}
        onCreated={({ gl }) => configureRenderer(gl)}
      >
        <Scene models={models} still={still} onLayer={onLayer} />
      </Canvas>
    </div>
  );
}
