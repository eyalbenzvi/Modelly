import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { PrintConfig } from "../data/types";
import type { LoadedModel } from "../engine/geometry";
import { configureRenderer, contactTexture, keyLight, studioEnvironment } from "./filament";
import { Gauge } from "./Gauge";
import { PrintBody } from "./printBody";

export function StudioLight({ size }: { size: number }) {
  const { gl, scene, invalidate } = useThree();
  const light = useMemo(() => keyLight(size), [size]);
  useLayoutEffect(() => {
    configureRenderer(gl);
    scene.environment = studioEnvironment(gl);
    scene.environmentIntensity = 0.62;
    invalidate();
  });
  useEffect(() => () => light.dispose(), [light]);
  return <primitive object={light} />;
}

export function SoftShadow({ x, z, opacity = 1 }: { x: number; z: number; opacity?: number }) {
  const texture = useMemo(() => contactTexture(), []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.12} renderOrder={-1} scale={[x * 1.5, z * 1.5, 1]}>
      <planeGeometry />
      <meshBasicMaterial map={texture} transparent depthWrite={false} opacity={opacity} />
    </mesh>
  );
}

const gridShader = {
  uniforms: { uR: { value: 200 } },
  vertexShader: "varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `varying vec3 vP; uniform float uR;
float g(vec2 p, float s, float w){ vec2 q = abs(fract(p/s - 0.5) - 0.5) * s; vec2 f = fwidth(p); vec2 l = 1.0 - smoothstep(vec2(w), vec2(w) + f * 1.2, q); return max(l.x, l.y); }
void main(){
  float fade = 1.0 - smoothstep(uR * 0.35, uR, length(vP.xz));
  float a = max(g(vP.xz, 10.0, 0.08) * 0.1, g(vP.xz, 50.0, 0.12) * 0.22);
  gl_FragColor = vec4(0.42, 0.16, 0.06, a * fade);
}`,
};

/** The plate: a 10 mm grid that fades out, plus shadow. */
export function Plate({ radius }: { radius: number }) {
  const uniforms = useMemo(() => ({ uR: { value: radius } }), [radius]);
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.05} renderOrder={-3}>
        <planeGeometry args={[radius * 2.2, radius * 2.2]} />
        <shaderMaterial key={radius} transparent depthWrite={false} vertexShader={gridShader.vertexShader} fragmentShader={gridShader.fragmentShader} uniforms={uniforms} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} receiveShadow renderOrder={-2}>
        <planeGeometry args={[radius * 5, radius * 5]} />
        <shadowMaterial opacity={0.2} color="#5a2410" depthWrite={false} />
      </mesh>
    </>
  );
}

function Card({ x, z }: { x: number; z: number }) {
  // 85.6 × 54 mm, the object everyone has at hand.
  const shape = useMemo(() => {
    const [w, h, r] = [85.6, 54, 3.2];
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + r, -h / 2);
    s.lineTo(w / 2 - r, -h / 2);
    s.absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0, false);
    s.lineTo(w / 2, h / 2 - r);
    s.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2, false);
    s.lineTo(-w / 2 + r, h / 2);
    s.absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(-w / 2, -h / 2 + r);
    s.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
  }, []);
  return (
    <group position={[x, 0.1, z]} rotation={[-Math.PI / 2, 0, 0.22]}>
      <mesh castShadow receiveShadow>
        <extrudeGeometry args={[shape, { depth: 0.8, bevelEnabled: false }]} />
        <meshStandardMaterial color="#1f6150" roughness={0.45} />
      </mesh>
      <mesh position={[-26, 6, 0.95]}>
        <planeGeometry args={[12, 9]} />
        <meshStandardMaterial color="#e2b45a" roughness={0.35} metalness={0.4} />
      </mesh>
      <mesh position={[0, 20, 0.95]}>
        <planeGeometry args={[85.6, 8]} />
        <meshStandardMaterial color="#17483b" />
      </mesh>
    </group>
  );
}

/** Keeps the customer's angle; only backs off when the object outgrows it. */
function Rig({ frame, midY, yaw, resetKey }: { frame: number; midY: number; yaw: number; resetKey: string }) {
  const { camera, controls, size, invalidate } = useThree();
  const last = useRef({ key: "", frame: 0 });
  useLayoutEffect(() => {
    const aspect = Math.min(1, size.width / size.height);
    const need = (frame * 2.95) / Math.pow(aspect, 0.7);
    const target = new THREE.Vector3(0, midY, 0);
    if (last.current.key !== resetKey) {
      camera.position.set(Math.sin(yaw) * need, midY + need * 0.36, Math.cos(yaw) * need);
    } else if (last.current.frame !== frame) {
      const old = (controls as unknown as { target?: THREE.Vector3 } | null)?.target ?? target;
      camera.position.sub(old).multiplyScalar(frame / last.current.frame).add(target);
    }
    last.current = { key: resetKey, frame };
    const orbit = controls as unknown as { target: THREE.Vector3; update(): void } | null;
    if (orbit) {
      orbit.target.copy(target);
      orbit.update();
    } else camera.lookAt(target);
    camera.near = frame / 20;
    camera.far = frame * 30;
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, controls, frame, midY, yaw, resetKey, size.width, size.height, invalidate]);
  return null;
}

interface Props {
  source: string;
  model: LoadedModel;
  config: PrintConfig;
  printPose: boolean;
  progress: number;
  overhang: boolean;
  /** Problem areas to paint red; the body turns neutral so they stand out. */
  mark: "walls" | "mesh" | null;
  minWall: number;
  compare: boolean;
  yaw: number;
  onHeight?: (mm: number) => void;
}

function Scene({ source, model, config, printPose, progress, overhang, mark, minWall, compare, yaw, onHeight }: Props) {
  const { invalidate } = useThree();
  const body = useMemo(() => new PrintBody(model.mesh, model.accent), [model]);
  useEffect(() => () => body.dispose(), [body]);
  const rotation = printPose ? model.stats.orientations[config.orientation].rotation : null;
  const look = useMemo(() => (mark ? { ...config, color: "chalk", accent: null } : config), [config, mark]);
  useMemo(() => body.update({ config: look, rotation, progress, overhang }), [body, look, rotation, progress, overhang]);
  useMemo(() => {
    const m = model.marks;
    if (!mark || !m) return body.setMarks(null, null);
    if (mark === "mesh") return body.setMarks(null, m.openEdges);
    const { positions, indices } = model.mesh;
    const out: number[] = [];
    m.thickness.forEach((t, i) => {
      if (!(t * config.scale < minWall)) return;
      for (let k = 0; k < 3; k++) out.push(...positions.subarray(indices[i * 3 + k] * 3, indices[i * 3 + k] * 3 + 3));
    });
    body.setMarks(new Float32Array(out), null);
  }, [body, model, mark, minWall, config.scale]);
  useLayoutEffect(() => invalidate());

  const s = body.size;
  const base = model.stats.dims;
  // Framed for the M size, so S looks smaller and L looks larger.
  const reach = Math.max(s.y, Math.hypot(s.x, s.z) * 0.92);
  const baseReach = Math.max(base.z, Math.hypot(base.x, base.y) * 0.92) * 1.15;
  const step = 1.25;
  const frame = reach <= baseReach ? baseReach : baseReach * step ** Math.ceil(Math.log(reach / baseReach) / Math.log(step));
  const wide = Math.hypot(s.x, s.z) / 2;
  const gaugeSize = frame / 165;
  const half = Math.max(s.x, s.z) / 2;
  // Flat objects sit lower in the frame. Taken at 100% so resizing never moves the camera.
  const poseHeight = rotation ? model.stats.orientations[config.orientation].dims.z : base.z;
  const midY = Math.min(0.5, (poseHeight / baseReach) * 0.5 + 0.16) * frame;
  // While the print is sliced the gauge reads the printed height, not the final one.
  const printed = progress < 1 ? s.y * progress : s.y;

  return (
    <>
      <StudioLight size={frame * 1.2} />
      <Plate radius={frame * 1.7} />
      <SoftShadow x={s.x} z={s.z} />
      <primitive object={body.group} />
      {compare && <Card x={half + 58} z={half * 0.25 + 18} />}
      <Gauge
        height={printed}
        label={printed.toFixed(1)}
        size={gaugeSize}
        offset={wide + gaugeSize * 14}
        beamTop={Math.max(s.y + 28 * gaugeSize, midY + frame * 0.56)}
        onDrag={progress < 1 ? undefined : onHeight}
      />
      <Rig frame={frame} midY={midY} yaw={yaw} resetKey={source} />
      <OrbitControls makeDefault enablePan={false} minDistance={frame * 1.1} maxDistance={frame * 6} maxPolarAngle={Math.PI * 0.62} enableDamping dampingFactor={0.12} />
    </>
  );
}

export default function Studio3D(props: Props) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ fov: 26 }}
      gl={{ antialias: true, stencil: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => configureRenderer(gl)}
      aria-hidden
    >
      <Scene {...props} />
    </Canvas>
  );
}
