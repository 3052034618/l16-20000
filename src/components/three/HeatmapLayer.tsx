import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useSceneStore } from '@/stores/useSceneStore';

export function HeatmapLayer() {
  const { heatmapPoints, heatmapVisible } = useSceneStore();
  const ref = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions: number[] = [];
    const colors: number[] = [];
    const sizes: number[] = [];

    heatmapPoints.forEach((pt) => {
      const y = 0.02 + pt.intensity * 0.8;
      positions.push(pt.x, y, pt.z);

      const intensity = pt.intensity;
      let r: number, g: number, b: number;
      if (intensity < 0.3) {
        const t = intensity / 0.3;
        r = 0; g = 0.3 + t * 0.4; b = 1;
      } else if (intensity < 0.6) {
        const t = (intensity - 0.3) / 0.3;
        r = 0.3 * t; g = 0.7 + t * 0.3; b = 1 - t * 0.3;
      } else if (intensity < 0.85) {
        const t = (intensity - 0.6) / 0.25;
        r = 0.3 + t * 0.7; g = 1 - t * 0.3; b = 0;
      } else {
        const t = (intensity - 0.85) / 0.15;
        r = 1; g = 0.7 - t * 0.5; b = 0;
      }

      colors.push(r, g, b);
      sizes.push(1.5 + pt.intensity * 3.5);
    });

    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
    return geo;
  }, [heatmapPoints]);

  const material = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.4, 'rgba(255,255,255,0.7)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);

    return new THREE.ShaderMaterial({
      uniforms: { uTexture: { value: tex } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float aSize;
        varying vec3 vColor;
        void main() {
          vColor = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (300.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform sampler2D uTexture;
        varying vec3 vColor;
        void main() {
          vec4 t = texture2D(uTexture, gl_PointCoord);
          gl_FragColor = vec4(vColor, 1.0) * t * 0.55;
        }
      `,
      vertexColors: true,
    });
  }, []);

  useFrame((state) => {
    if (!ref.current || !heatmapVisible) return;
    const mat = ref.current.material as THREE.ShaderMaterial;
    mat.opacity = 0.9 + Math.sin(state.clock.elapsedTime * 1.2) * 0.1;
  });

  if (!heatmapVisible) return null;

  return (
    <group>
      <points ref={ref} geometry={geometry} material={material} />
    </group>
  );
}

export function PriceLegend() {
  const { priceColorVisible } = useSceneStore();
  if (!priceColorVisible) return null;

  const levels = [
    { level: 1, label: '低价区', color: '#1E88E5' },
    { level: 2, label: '较低', color: '#43A047' },
    { level: 3, label: '标准', color: '#FDD835' },
    { level: 4, label: '热门', color: '#FB8C00' },
    { level: 5, label: '核心', color: '#E53935' },
  ];

  return (
    <div className="absolute left-4 bottom-4 glass-card p-3 z-20">
      <div className="text-[10px] text-gray-400 uppercase tracking-wider mb-2">
        智能价格区间
      </div>
      <div className="flex gap-1.5">
        {levels.map((l) => (
          <div key={l.level} className="flex flex-col items-center">
            <div
              className="w-7 h-4 rounded-sm"
              style={{ background: l.color, boxShadow: `0 0 8px ${l.color}80` }}
            />
            <span className="text-[9px] mt-1 text-gray-400">{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
