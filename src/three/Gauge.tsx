import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { HeightGauge } from "./gauge";

interface Props {
  height: number;
  label: string;
  unit?: string;
  size: number;
  /** Horizontal gap from the axis of the object to the beam. */
  offset: number;
  beamTop: number;
  onDrag?: (height: number) => void;
  onDragging?: (active: boolean) => void;
}

export function Gauge({ height, label, unit = "mm", size, offset, beamTop, onDrag, onDragging }: Props) {
  const gauge = useMemo(() => new HeightGauge(), []);
  const pivot = useRef<THREE.Group>(null);
  const grab = useRef<number | null>(null);
  const { camera, gl, invalidate, controls } = useThree();
  const plane = useMemo(() => new THREE.Plane(), []);

  useEffect(() => () => gauge.dispose(), [gauge]);
  useEffect(() => {
    gauge.layout(size, height, beamTop, Math.max(4, offset * 0.55));
    gauge.draw(label, unit);
    invalidate();
  }, [gauge, size, height, beamTop, offset, label, unit, invalidate]);

  // Always stand to the left of the object as the viewer orbits.
  useFrame(() => {
    if (!pivot.current) return;
    const p = pivot.current.parent!.getWorldPosition(new THREE.Vector3());
    pivot.current.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
  });

  const heightAt = (e: ThreeEvent<PointerEvent>) => {
    const at = gauge.head.getWorldPosition(new THREE.Vector3());
    const n = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
    plane.setFromNormalAndCoplanarPoint(n, at);
    const hit = e.ray.intersectPlane(plane, new THREE.Vector3());
    return hit ? hit.y : null;
  };
  const setOrbit = (on: boolean) => {
    if (controls) (controls as unknown as { enabled: boolean }).enabled = on;
  };
  const release = () => {
    if (grab.current === null) return;
    grab.current = null;
    setOrbit(true);
    onDragging?.(false);
  };

  return (
    <group ref={pivot}>
      <group position={[-offset, 0, 0]}>
        <primitive
          object={gauge.group}
          onPointerOver={() => onDrag && (gl.domElement.style.cursor = "ns-resize")}
          onPointerOut={() => (gl.domElement.style.cursor = "")}
          onPointerDown={(e: ThreeEvent<PointerEvent>) => {
            if (!onDrag) return;
            const y = heightAt(e);
            if (y === null) return;
            e.stopPropagation();
            (e.target as Element).setPointerCapture(e.pointerId);
            grab.current = y - height;
            setOrbit(false);
            onDragging?.(true);
          }}
          onPointerMove={(e: ThreeEvent<PointerEvent>) => {
            if (grab.current === null) return;
            const y = heightAt(e);
            if (y !== null) onDrag?.(Math.max(0, y - grab.current));
          }}
          onPointerUp={release}
          onPointerCancel={release}
        />
      </group>
    </group>
  );
}
