import { useEffect, useRef, Suspense } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, Stars, Effects, Trail } from '@react-three/drei';
import { EffectComposer, Bloom, DepthOfField, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { CityEnvironment } from './CityEnvironment';
import { BillboardLayer } from './BillboardLayer';
import { HeatmapLayer } from './HeatmapLayer';
import { useSceneStore } from '@/stores/useSceneStore';
import type { SceneView } from '@/types';

const viewPresets: Record<SceneView, { position: [number, number, number]; target: [number, number, number] }> = {
  overview: { position: [60, 75, 90], target: [0, 0, 5] },
  commercial: { position: [-45, 35, -15], target: [-50, 5, -30] },
  mainroad: { position: [0, 28, 40], target: [0, 3, 0] },
  community: { position: [0, 30, 75], target: [0, 5, 45] },
  center: { position: [25, 22, 45], target: [0, 12, 30] },
};

function CameraController() {
  const { camera } = useThree();
  const controlsRef = useRef<any>(null);
  const { currentView, cruiseMode, cruiseSpeed, billboards, selectedBillboardId, updateRealTimeData } = useSceneStore();
  const cruiseAngle = useRef(0);
  const targetPos = useRef(new THREE.Vector3());
  const targetLookAt = useRef(new THREE.Vector3());

  useEffect(() => {
    const preset = viewPresets[currentView];
    if (preset) {
      targetPos.current.set(...preset.position);
      targetLookAt.current.set(...preset.target);
    }
  }, [currentView]);

  useEffect(() => {
    if (selectedBillboardId) {
      const bb = billboards.find((b) => b.id === selectedBillboardId);
      if (bb) {
        const offset = new THREE.Vector3(15, 12, 18);
        targetPos.current.set(bb.position.x + offset.x, bb.position.y + offset.y, bb.position.z + offset.z);
        targetLookAt.current.set(bb.position.x, bb.position.y + bb.size.height / 2, bb.position.z);
      }
    }
  }, [selectedBillboardId, billboards]);

  useEffect(() => {
    const id = setInterval(updateRealTimeData, 3000);
    return () => clearInterval(id);
  }, [updateRealTimeData]);

  useFrame((state, delta) => {
    if (cruiseMode) {
      cruiseAngle.current += delta * 0.08 * cruiseSpeed;
      const r = 110;
      targetPos.current.set(
        Math.cos(cruiseAngle.current) * r,
        55 + Math.sin(cruiseAngle.current * 0.5) * 15,
        Math.sin(cruiseAngle.current) * r - 10,
      );
      targetLookAt.current.set(0, 5, 5);
    }

    camera.position.lerp(targetPos.current, 0.04);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(targetLookAt.current, 0.04);
      controlsRef.current.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.06}
      minDistance={15}
      maxDistance={250}
      maxPolarAngle={Math.PI / 2.1}
      minPolarAngle={0.15}
    />
  );
}

function DroneEntity() {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    const r = 45;
    const angle = t * 0.15;
    ref.current.position.set(
      Math.cos(angle) * r,
      22 + Math.sin(t * 0.8) * 3,
      Math.sin(angle) * r + 5,
    );
    ref.current.lookAt(Math.cos(angle + 0.1) * r, 15, Math.sin(angle + 0.1) * r + 5);
    ref.current.rotateZ(Math.sin(t * 12) * 0.04);
  });

  return (
    <group ref={ref}>
      <Trail width={2} length={6} color="#00D4FF" attenuation={(t) => t * t}>
        <mesh>
          <boxGeometry args={[0.6, 0.2, 0.6]} />
          <meshStandardMaterial color="#00D4FF" emissive="#00D4FF" emissiveIntensity={1.2} />
        </mesh>
      </Trail>
      <mesh position={[0.5, 0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.02, 1.2]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <mesh position={[-0.5, 0.05, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.02, 1.2]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      <pointLight color="#00D4FF" intensity={0.6} distance={15} />
    </group>
  );
}

interface Scene3DProps {
  onSelectBillboard: (id: string) => void;
}

export default function Scene3D({ onSelectBillboard }: Scene3DProps) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [60, 75, 90], fov: 50, near: 0.1, far: 1000 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#050A14']} />
      <fog attach="fog" args={['#050A14', 120, 280]} />

      <CameraController />

      <Suspense fallback={null}>
        <ambientLight intensity={0.25} color="#6B8FFF" />
        <directionalLight
          position={[60, 100, 40]}
          intensity={0.35}
          color="#8FB8FF"
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
        />
        <hemisphereLight args={['#0D2137', '#071120', 0.4]} />
        <pointLight position={[0, 25, 30]} intensity={0.5} color="#00D4FF" distance={80} />
        <pointLight position={[-50, 18, -30]} intensity={0.4} color="#FF8C00" distance={70} />
        <pointLight position={[50, 18, 0]} intensity={0.4} color="#FFC107" distance={70} />

        <Stars radius={200} depth={50} count={3000} factor={4} fade speed={0.3} />
        <CityEnvironment />
        <HeatmapLayer />
        <BillboardLayer onSelect={onSelectBillboard} />
        <DroneEntity />

        <Effects>
          <EffectComposer multisampling={4}>
            <Bloom
              intensity={0.9}
              luminanceThreshold={0.15}
              luminanceSmoothing={0.9}
              mipmapBlur
            />
            <DepthOfField target={[0, 10, 0]} focalLength={0.015} bokehScale={3} height={600} />
            <Vignette eskil={false} offset={0.2} darkness={0.85} />
          </EffectComposer>
        </Effects>
      </Suspense>
    </Canvas>
  );
}
