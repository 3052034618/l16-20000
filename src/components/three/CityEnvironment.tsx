import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface BuildingProps {
  position: [number, number, number];
  size: [number, number, number];
  color?: string;
  emissive?: string;
  emissiveIntensity?: number;
  windowColor?: string;
}

export function Building({
  position,
  size,
  color = '#1E293B',
  emissive = '#00D4FF',
  emissiveIntensity = 0.04,
  windowColor = '#00D4FF',
}: BuildingProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  const windowsTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 128, 256);
    const cols = 8;
    const rows = 20;
    const wW = 8;
    const wH = 8;
    const gapX = (128 - cols * wW) / (cols + 1);
    const gapY = (256 - rows * wH) / (rows + 1);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const lit = Math.random() > 0.35;
        const alpha = lit ? 0.5 + Math.random() * 0.5 : 0.05;
        const isWarm = Math.random() > 0.7;
        ctx.fillStyle = isWarm
          ? `rgba(255, 180, 80, ${alpha})`
          : `rgba(0, 212, 255, ${alpha * 0.7})`;
        ctx.fillRect(gapX + c * (wW + gapX), gapY + r * (wH + gapY), wW, wH);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }, [color]);

  const geo = useMemo(() => {
    const g = new THREE.BoxGeometry(...size);
    const uvs = g.attributes.uv;
    if (uvs) {
      for (let i = 0; i < uvs.count; i++) {
        const y = uvs.getY(i);
        if (y > 0.95 || y < 0.05) {
          uvs.setY(i, y > 0.5 ? 1 : 0);
        }
      }
    }
    return g;
  }, [size]);

  return (
    <mesh ref={meshRef} position={position} castShadow receiveShadow geometry={geo}>
      <meshStandardMaterial
        map={windowsTexture}
        color={color}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
        roughness={0.7}
        metalness={0.15}
      />
    </mesh>
  );
}

export function CityEnvironment() {
  const groupRef = useRef<THREE.Group>(null);

  const buildings = useMemo(() => {
    const list: BuildingProps[] = [];
    
    // 监管中心 - 中心地标
    list.push({
      position: [0, 10, 30],
      size: [16, 20, 10],
      color: '#1E3A5F',
      emissive: '#00D4FF',
      emissiveIntensity: 0.08,
    });
    list.push({
      position: [0, 22, 30],
      size: [10, 4, 6],
      color: '#0D2137',
      emissive: '#00D4FF',
      emissiveIntensity: 0.12,
    });

    // 商业区建筑群 (左上)
    const comConfig = [
      { cx: -50, cz: -30, w: 40, d: 35 },
    ];
    comConfig.forEach((cfg) => {
      for (let i = 0; i < 18; i++) {
        const bx = cfg.cx + (Math.random() - 0.5) * cfg.w;
        const bz = cfg.cz + (Math.random() - 0.5) * cfg.d;
        const h = 8 + Math.random() * 24;
        const w = 4 + Math.random() * 6;
        const d = 4 + Math.random() * 6;
        list.push({
          position: [bx, h / 2, bz],
          size: [w, h, d],
          color: Math.random() > 0.5 ? '#1E293B' : '#0F172A',
          emissiveIntensity: 0.03 + Math.random() * 0.04,
        });
      }
    });

    // 第二商业区 (中上偏左)
    for (let i = 0; i < 12; i++) {
      const bx = -28 + (Math.random() - 0.5) * 25;
      const bz = -18 + (Math.random() - 0.5) * 20;
      const h = 6 + Math.random() * 18;
      list.push({
        position: [bx, h / 2, bz],
        size: [3.5 + Math.random() * 5, h, 3.5 + Math.random() * 5],
        color: Math.random() > 0.5 ? '#1E293B' : '#0F172A',
        emissiveIntensity: 0.03 + Math.random() * 0.04,
      });
    }

    // 主干道两侧 - 长安街 (横向)
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 10; i++) {
        const t = i / 9;
        const bx = -40 + t * 80;
        const bz = side * 8 + (Math.random() - 0.5) * 5;
        const h = 6 + Math.random() * 16;
        list.push({
          position: [bx, h / 2, bz],
          size: [4 + Math.random() * 4, h, 3 + Math.random() * 3],
          color: '#1E293B',
          emissiveIntensity: 0.03 + Math.random() * 0.03,
        });
      }
    }

    // 主干道两侧 - 建国门 (纵向, x≈40-60)
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 8; i++) {
        const t = i / 7;
        const bx = 50 + side * 8 + (Math.random() - 0.5) * 4;
        const bz = -35 + t * 70;
        const h = 5 + Math.random() * 14;
        list.push({
          position: [bx, h / 2, bz],
          size: [3 + Math.random() * 3, h, 4 + Math.random() * 4],
          color: '#1E293B',
          emissiveIntensity: 0.03,
        });
      }
    }

    // 社区建筑群 - 太阳宫 (左下)
    for (let i = 0; i < 14; i++) {
      const bx = -55 + (Math.random() - 0.5) * 25;
      const bz = 42 + (Math.random() - 0.5) * 20;
      const h = 4 + Math.random() * 6;
      list.push({
        position: [bx, h / 2, bz],
        size: [3 + Math.random() * 3, h, 3 + Math.random() * 3],
        color: '#1A2744',
        emissive: '#FFB347',
        emissiveIntensity: 0.02 + Math.random() * 0.03,
      });
    }

    // 社区建筑群 - 望京 (右下)
    for (let i = 0; i < 14; i++) {
      const bx = 48 + (Math.random() - 0.5) * 25;
      const bz = 48 + (Math.random() - 0.5) * 20;
      const h = 4 + Math.random() * 6;
      list.push({
        position: [bx, h / 2, bz],
        size: [3 + Math.random() * 3, h, 3 + Math.random() * 3],
        color: '#1A2744',
        emissive: '#FFB347',
        emissiveIntensity: 0.02 + Math.random() * 0.03,
      });
    }

    return list;
  }, []);

  const roads = useMemo(() => {
    return [
      { position: [0, 0.03, 0], size: [200, 1, 14], rotation: [0, 0, 0] },     // 长安街 横
      { position: [50, 0.03, 0], size: [14, 1, 140], rotation: [0, 0, 0] },    // 建国门 纵
    ];
  }, []);

  const streetLightPositions = useMemo(() => {
    const arr: [number, number, number][] = [];
    for (let side = -1; side <= 1; side += 2) {
      for (let x = -90; x <= 90; x += 12) {
        arr.push([x, 0, side * 9]);
      }
    }
    return arr;
  }, []);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.position.y = Math.sin(t * 0.05) * 0.05;
  });

  return (
    <group ref={groupRef}>
      {/* 地面 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[300, 220]} />
        <meshStandardMaterial
          color="#071120"
          roughness={0.95}
          metalness={0}
        />
      </mesh>

      {/* 网格地面 */}
      <gridHelper args={[280, 140, 'rgba(0,212,255,0.04)', 'rgba(0,212,255,0.02)']} position={[0, 0.01, 0]} />

      {/* 道路 */}
      {roads.map((r, i) => (
        <mesh key={`road-${i}`} position={r.position as [number, number, number]} receiveShadow>
          <boxGeometry args={r.size as [number, number, number]} />
          <meshStandardMaterial color="#1a1f2e" roughness={0.85} />
        </mesh>
      ))}

      {/* 道路中心线 */}
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[200, 0.1, 0.4]} />
        <meshStandardMaterial color="rgba(255,220,100,0.7)" emissive="#FFC107" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[50, 0.1, 0]}>
        <boxGeometry args={[0.4, 0.1, 140]} />
        <meshStandardMaterial color="rgba(255,220,100,0.7)" emissive="#FFC107" emissiveIntensity={0.4} />
      </mesh>

      {/* 建筑 */}
      {buildings.map((b, i) => (
        <Building key={`bld-${i}`} {...b} />
      ))}

      {/* 路灯 */}
      {streetLightPositions.map((pos, i) => (
        <group key={`sl-${i}`} position={pos}>
          <mesh position={[0, 2.5, 0]}>
            <cylinderGeometry args={[0.05, 0.08, 5]} />
            <meshStandardMaterial color="#334155" metalness={0.7} />
          </mesh>
          <mesh position={[0, 5.1, 0]}>
            <sphereGeometry args={[0.25, 12, 12]} />
            <meshStandardMaterial color="#FFC107" emissive="#FFC107" emissiveIntensity={1.5} />
          </mesh>
          <pointLight color="#FFB347" intensity={0.4} distance={18} position={[0, 5, 0]} />
        </group>
      ))}

      {/* 区域地标圆盘 */}
      <DiscLabel position={[-50, 0.05, -30]} label="商业区" color="#00D4FF" radius={20} />
      <DiscLabel position={[-28, 0.05, -18]} label="步行街" color="#00D4FF" radius={14} />
      <DiscLabel position={[0, 0.05, 0]} label="长安街" color="#FFC107" radius={16} />
      <DiscLabel position={[50, 0.05, 0]} label="建国门" color="#FFC107" radius={14} />
      <DiscLabel position={[0, 0.05, 30]} label="监管中心" color="#00E396" radius={14} />
      <DiscLabel position={[-55, 0.05, 42]} label="太阳宫社区" color="#FF8C00" radius={14} />
      <DiscLabel position={[48, 0.05, 48]} label="望京社区" color="#FF8C00" radius={14} />
    </group>
  );
}

function DiscLabel({
  position,
  label,
  color,
  radius,
}: {
  position: [number, number, number];
  label: string;
  color: string;
  radius: number;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (ringRef.current) {
      ringRef.current.rotation.z = state.clock.elapsedTime * 0.2;
    }
  });
  return (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius * 0.85, radius, 64]} />
        <meshBasicMaterial color={color} transparent opacity={0.15} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius * 0.95, radius * 0.98, 3, 1, 0, Math.PI * 0.7]} />
        <meshBasicMaterial color={color} transparent opacity={0.6} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius * 0.8, 64]} />
        <meshBasicMaterial color={color} transparent opacity={0.04} />
      </mesh>
    </group>
  );
}
