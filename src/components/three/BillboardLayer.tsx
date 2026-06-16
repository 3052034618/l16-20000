import { useRef, useMemo, useState } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { Billboard, Html } from '@react-three/drei';
import * as THREE from 'three';
import type { Billboard as BillboardType } from '@/types';
import { useSceneStore } from '@/stores/useSceneStore';
import { useContractStore } from '@/stores/useContractStore';

const priceColors = {
  1: '#1E88E5',
  2: '#43A047',
  3: '#FDD835',
  4: '#FB8C00',
  5: '#E53935',
};

interface Billboard3DProps {
  data: BillboardType;
  contractExpired: boolean;
  onClick: () => void;
}

export function Billboard3D({ data, contractExpired, onClick }: Billboard3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const frameRef = useRef<THREE.Mesh>(null);
  const screenRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const { priceColorVisible, selectedBillboardId, hoveredBillboardId, setHoveredBillboard } = useSceneStore();

  const isSelected = selectedBillboardId === data.id;
  const isHovered = hovered || hoveredBillboardId === data.id;

  const effectiveStatus = contractExpired && data.status === 'online' ? 'contract_expired' : data.status;

  const statusColor = useMemo(() => {
    switch (effectiveStatus) {
      case 'online': return '#00E396';
      case 'fault': return '#FF3D57';
      case 'maintenance': return '#FFC107';
      case 'contract_expired': return '#FF3D57';
      default: return '#64748B';
    }
  }, [effectiveStatus]);

  const statusLabel = useMemo(() => {
    switch (effectiveStatus) {
      case 'online': return '在线';
      case 'fault': return '故障';
      case 'maintenance': return '维护';
      case 'contract_expired': return '停播';
      default: return '离线';
    }
  }, [effectiveStatus]);

  const displayColor = useMemo(() => {
    if (priceColorVisible) return priceColors[data.priceLevel];
    return statusColor;
  }, [priceColorVisible, data.priceLevel, statusColor]);

  const scaleFactor = isHovered ? 1.06 : isSelected ? 1.04 : 1;

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    const baseY = data.position.y + (data.size.height / 2);
    groupRef.current.position.y = baseY + (isHovered ? Math.sin(t * 2) * 0.1 : 0);
    
    if (frameRef.current && isHovered) {
      const mat = frameRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.6 + Math.sin(t * 4) * 0.2;
    }
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    setHoveredBillboard(data.id);
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(false);
    if (hoveredBillboardId === data.id) setHoveredBillboard(null);
    document.body.style.cursor = 'default';
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onClick();
  };

  const screenTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    const W = 256;
    const H = Math.floor(256 * (data.size.height / data.size.width));
    canvas.width = W;
    canvas.height = Math.max(H, 128);
    const ctx = canvas.getContext('2d')!;

    if (contractExpired && data.status === 'online') {
      ctx.fillStyle = '#1a0505';
      ctx.fillRect(0, 0, W, canvas.height);
      ctx.strokeStyle = '#FF3D57';
      ctx.lineWidth = 3;
      ctx.strokeRect(0, 0, W, canvas.height);
      ctx.fillStyle = '#FF3D57';
      ctx.font = 'bold 20px "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('合同过期', W / 2, canvas.height / 2 - 10);
      ctx.font = '14px "Noto Sans SC", sans-serif';
      ctx.fillStyle = '#FF3D5788';
      ctx.fillText('已自动停播', W / 2, canvas.height / 2 + 15);
      ctx.textAlign = 'left';
      ctx.font = 'bold 16px "JetBrains Mono", monospace';
      ctx.fillStyle = '#FF3D5788';
      ctx.fillText(data.code, 12, canvas.height - 12);
    } else {
      const grad = ctx.createLinearGradient(0, 0, W, canvas.height);
      grad.addColorStop(0, '#0D2137');
      grad.addColorStop(0.5, displayColor + '33');
      grad.addColorStop(1, '#1E3A5F');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, canvas.height);

      ctx.strokeStyle = displayColor;
      ctx.lineWidth = 3;
      ctx.strokeRect(0, 0, W, canvas.height);

      ctx.fillStyle = '#FFFFFFCC';
      ctx.font = 'bold 18px "Noto Sans SC", sans-serif';
      ctx.fillText(data.currentContentTitle.slice(0, 8), 16, 32);

      ctx.fillStyle = displayColor;
      ctx.font = 'bold 22px "JetBrains Mono", monospace';
      ctx.fillText(data.code, 16, canvas.height - 20);

      const barW = W - 32;
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(16, canvas.height - 48, barW, 6);
      const progress = (data.dailyPlayCount % 200) / 200;
      ctx.fillStyle = displayColor;
      ctx.fillRect(16, canvas.height - 48, barW * progress, 6);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, [data.id, displayColor, data.code, data.currentContentTitle, data.dailyPlayCount, contractExpired]);

  return (
    <group
      ref={groupRef}
      position={[data.position.x, data.position.y + data.size.height / 2, data.position.z]}
      rotation={[data.rotation.x, data.rotation.y, data.rotation.z]}
      scale={scaleFactor}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {/* 支柱 */}
      <mesh position={[0, -data.size.height / 2 - 2, 0]}>
        <boxGeometry args={[0.3, 4, 0.3]} />
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* 边框 */}
      <mesh ref={frameRef} position={[0, 0, -0.1]}>
        <boxGeometry args={[data.size.width + 0.4, data.size.height + 0.4, 0.3]} />
        <meshStandardMaterial
          color="#0F172A"
          emissive={isHovered || isSelected ? displayColor : statusColor}
          emissiveIntensity={isSelected ? 0.5 : 0.2}
          metalness={0.8}
          roughness={0.3}
        />
      </mesh>

      {/* 显示屏 */}
      <mesh ref={screenRef} position={[0, 0, 0.06]}>
        <planeGeometry args={[data.size.width, data.size.height]} />
        <meshBasicMaterial
          map={screenTexture}
          toneMapped={false}
        />
      </mesh>

      {/* 状态指示灯 */}
      <mesh position={[data.size.width / 2 + 0.3, data.size.height / 2 + 0.3, 0]}>
        <sphereGeometry args={[0.18, 12, 12]} />
        <meshStandardMaterial
          color={statusColor}
          emissive={statusColor}
          emissiveIntensity={data.status === 'fault' ? 1.2 : 0.8}
        />
      </mesh>
      <pointLight color={statusColor} intensity={data.status === 'fault' ? 0.8 : 0.3} distance={4} />

      {/* 选中/悬停光环 */}
      {(isSelected || isHovered) && (
        <mesh position={[0, -data.size.height / 2 - 0.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[Math.max(data.size.width * 0.7, 1.5), Math.max(data.size.width * 0.7, 1.5) + 0.2, 48]} />
          <meshBasicMaterial color={displayColor} transparent opacity={0.6} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* 信息浮层 */}
      {isHovered && (
        <Billboard follow={true} position={[0, data.size.height / 2 + 1.8, 0]}>
          <div
            className="pointer-events-none glass-card p-3 min-w-[220px] shadow-glow-cyan"
            style={{ borderColor: displayColor + '55' }}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-tech-cyan font-mono font-bold text-sm">{data.code}</span>
              <span
                className="chip text-[10px]"
                style={{
                  background: statusColor + '22',
                  color: statusColor,
                  border: `1px solid ${statusColor}55`,
                }}
              >
                {statusLabel}
              </span>
            </div>
            <div className="text-white text-sm font-medium mb-2">{data.name}</div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
              <div className="text-gray-400">运营方</div>
              <div className="text-gray-200">{data.operatorName}</div>
              <div className="text-gray-400">尺寸</div>
              <div className="text-gray-200 font-mono">{data.size.width}×{data.size.height}m</div>
              <div className="text-gray-400">今日播放</div>
              <div className="text-tech-cyan font-mono">{data.dailyPlayCount}次</div>
              <div className="text-gray-400">实时人流</div>
              <div className="text-heat-yellow font-mono">{data.realtimePedestrians.toLocaleString()}</div>
              <div className="text-gray-400">当前价格</div>
              <div style={{ color: displayColor }} className="font-mono font-bold">¥{data.currentPrice.toLocaleString()}</div>
            </div>
            <div className="mt-2 pt-2 border-t border-white/10">
              <div className="text-[10px] text-gray-400 mb-1">当前内容</div>
              <div className="text-[11px] text-white flex items-center gap-1">
                <span className="inline-block w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#00D4FF' }} />
                {data.currentContentTitle}
              </div>
            </div>
          </div>
        </Billboard>
      )}
    </group>
  );
}

interface BillboardLayerProps {
  onSelect: (id: string) => void;
}

export function BillboardLayer({ onSelect }: BillboardLayerProps) {
  const { billboards } = useSceneStore();
  const { contracts } = useContractStore();

  const expiredBillboardIds = useMemo(() => {
    const ids = new Set<string>();
    contracts.forEach(c => {
      if (c.status === 'expired' || c.status === 'terminated') {
        ids.add(c.billboardId);
      }
    });
    return ids;
  }, [contracts]);

  return (
    <group>
      {billboards.map((bb) => (
        <Billboard3D key={bb.id} data={bb} contractExpired={expiredBillboardIds.has(bb.id)} onClick={() => onSelect(bb.id)} />
      ))}
    </group>
  );
}
