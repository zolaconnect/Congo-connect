"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";

function Orbiter({ i }: { i: number }) {
  const ref = useRef<Group>(null);
  useFrame((s) => { if (ref.current) { const t = s.clock.elapsedTime * 0.6 + i * 2.1; ref.current.position.set(Math.cos(t) * 2, Math.sin(t * 0.7) * 0.9, Math.sin(t) * 2); } });
  return <group ref={ref}><mesh><sphereGeometry args={[0.16, 16, 16]} /><meshStandardMaterial color="#f9c80e" emissive="#f9c80e" emissiveIntensity={0.9} /></mesh></group>;
}
function Scene({ animate }: { animate: boolean }) {
  const g = useRef<Group>(null);
  useFrame((_, d) => { if (animate && g.current) { g.current.rotation.y += d * 0.25; g.current.rotation.x += d * 0.07; } });
  return (
    <>
      <ambientLight intensity={0.9} /><directionalLight position={[3, 4, 5]} intensity={2.2} color="#e6ffe9" />
      <group ref={g}>
        <mesh><icosahedronGeometry args={[1.05, 1]} /><meshStandardMaterial color="#0f7a3c" metalness={0.35} roughness={0.25} flatShading /></mesh>
        <mesh scale={1.55}><icosahedronGeometry args={[1, 1]} /><meshBasicMaterial color="#f9c80e" wireframe transparent opacity={0.4} /></mesh>
        {[0, 1, 2].map((i) => <Orbiter key={i} i={i} />)}
      </group>
    </>
  );
}
/** Élément 3D léger : ~30 triangles, DPR plafonné, rendu statique si « réduire les animations ». */
export default function Hero3D() {
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 5.2], fov: 45 }} frameloop={reduce ? "demand" : "always"} gl={{ antialias: true, alpha: true, powerPreference: "low-power" }} aria-hidden>
      <Scene animate={!reduce} />
    </Canvas>
  );
}
