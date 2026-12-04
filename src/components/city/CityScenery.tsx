import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import houseAsset from "@/assets/models/sapiens-house.glb.asset.json";
import fountainAsset from "@/assets/models/sapiens-fountain.glb.asset.json";

export type CityPalette = Record<"ground" | "rock" | "stone" | "roof" | "accent" | "leaf" | "water" | "window" | "sky" | "gold" | "fog" | "light" | "fill", string>;

export function useGroundTexture() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas"); canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "rgb(220,220,220)"; ctx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 1700; i++) {
        const v = 165 + i % 65; ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect((i * 37) % 128, (i * 67 + Math.floor(i / 128) * 13) % 128, 1, 2);
      }
    }
    const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); return t;
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function normalize(scene: THREE.Group, height: number) {
  const clone = scene.clone(true);
  const bounds = new THREE.Box3().setFromObject(clone);
  const size = bounds.getSize(new THREE.Vector3()); const center = bounds.getCenter(new THREE.Vector3());
  const scale = height / Math.max(0.001, size.y);
  clone.scale.setScalar(scale); clone.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
  clone.traverse((obj) => { if (obj instanceof THREE.Mesh) { obj.castShadow = true; obj.receiveShadow = true; } });
  return clone;
}

export function CityScenery({ p, stage, onReady }: { p: CityPalette; stage: number; onReady: () => void }) {
  const house = useGLTF(houseAsset.url); const fountain = useGLTF(fountainAsset.url);
  const houses = useMemo(() => Array.from({ length: 3 + stage }, () => normalize(house.scene, 0.6)), [house.scene, stage]);
  const plaza = useMemo(() => normalize(fountain.scene, 0.4), [fountain.scene]);
  const ready = useRef(false);
  useFrame(() => { if (!ready.current) { ready.current = true; onReady(); } });
  return <group>
    {houses.map((model, i) => { const a = Math.PI * (0.24 + i * 0.045); return <group key={i} position={[Math.cos(a) * 4.9, 0, Math.sin(a) * 4.9]} rotation-y={-a}><primitive object={model} /></group>; })}
    <group position={[0.8, 0, 3.5]}><primitive object={plaza} /></group>
    {[[0, -2.8], [-2.4, 0.9], [2.2, 1.25], [2.1, -1.75]].map(([x = 0, z = 0], i) => {
      const length = Math.hypot(x, z) * 2;
      return <mesh key={i} receiveShadow position={[x / 2, 0.018, z / 2]} rotation-y={Math.atan2(x, z)}><boxGeometry args={[0.28, 0.025, length]} /><meshStandardMaterial color={p.stone} roughness={0.95} /></mesh>;
    })}
    {/* Docks and garden stepping stones remain abstract modular geometry. */}
    <group position={[4.7, -0.05, -2.5]} rotation-y={0.6}>
      {Array.from({ length: 7 }, (_, i) => <mesh key={i} receiveShadow position={[0, 0, i * 0.16]}><boxGeometry args={[0.7, 0.07, 0.12]} /><meshStandardMaterial color={p.rock} /></mesh>)}
    </group>
    {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[-2.5 + Math.sin(i * 0.5) * 0.25, 0.02, -1.5 - i * 0.22]}><cylinderGeometry args={[0.13, 0.13, 0.04, 6]} /><meshStandardMaterial color={p.stone} /></mesh>)}
    {[[-1.3, 0.8], [1.3, -0.8]].map(([x = 0, z = 0], i) => <group key={i} position={[x, 0, z]}>
      <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.02, 0.02, 1.4, 6]} /><meshStandardMaterial color={p.rock} /></mesh>
      <mesh position={[0.17, 1.2, 0]}><planeGeometry args={[0.32, 0.22]} /><meshStandardMaterial color={p.accent} side={THREE.DoubleSide} /></mesh>
    </group>)}
  </group>;
}
