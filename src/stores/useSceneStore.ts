import { create } from 'zustand';
import type { Billboard, SceneView } from '@/types';
import { mockBillboards, mockHeatmapPoints } from '@/data/mockData';
import type { HeatmapPoint } from '@/types';

interface SceneState {
  billboards: Billboard[];
  heatmapPoints: HeatmapPoint[];
  heatmapVisible: boolean;
  priceColorVisible: boolean;
  labelsVisible: boolean;
  currentView: SceneView;
  selectedBillboardId: string | null;
  hoveredBillboardId: string | null;
  cruiseMode: boolean;
  cruiseSpeed: number;
  autoWorkOrderCreated: Set<string>;
  setCurrentView: (view: SceneView) => void;
  setSelectedBillboard: (id: string | null) => void;
  setHoveredBillboard: (id: string | null) => void;
  toggleHeatmap: () => void;
  togglePriceColor: () => void;
  toggleLabels: () => void;
  toggleCruise: () => void;
  setCruiseSpeed: (speed: number) => void;
  updateRealTimeData: () => void;
  markAutoWorkOrderCreated: (billboardId: string) => void;
}

export const useSceneStore = create<SceneState>((set, get) => ({
  billboards: mockBillboards,
  heatmapPoints: mockHeatmapPoints,
  heatmapVisible: true,
  priceColorVisible: true,
  labelsVisible: true,
  currentView: 'overview',
  selectedBillboardId: null,
  hoveredBillboardId: null,
  cruiseMode: false,
  cruiseSpeed: 1,
  autoWorkOrderCreated: new Set<string>(),

  setCurrentView: (view) => set({ currentView: view }),
  setSelectedBillboard: (id) => set({ selectedBillboardId: id }),
  setHoveredBillboard: (id) => set({ hoveredBillboardId: id }),
  toggleHeatmap: () => set(s => ({ heatmapVisible: !s.heatmapVisible })),
  togglePriceColor: () => set(s => ({ priceColorVisible: !s.priceColorVisible })),
  toggleLabels: () => set(s => ({ labelsVisible: !s.labelsVisible })),
  toggleCruise: () => set(s => ({ cruiseMode: !s.cruiseMode })),
  setCruiseSpeed: (speed) => set({ cruiseSpeed: speed }),
  markAutoWorkOrderCreated: (billboardId) => {
    const s = get().autoWorkOrderCreated;
    const next = new Set(s);
    next.add(billboardId);
    set({ autoWorkOrderCreated: next });
  },

  updateRealTimeData: () => {
    const { billboards, autoWorkOrderCreated } = get();
    const updated = billboards.map(b => {
      const delta = (Math.random() - 0.5) * 0.15;
      const newPriceLevel = Math.max(1, Math.min(5, b.priceLevel + delta)) as 1 | 2 | 3 | 4 | 5;
      const currentPrice = Math.floor(b.basePrice * (1 + (newPriceLevel - 3) * 0.25));
      return {
        ...b,
        realtimePedestrians: Math.max(0, b.realtimePedestrians + Math.floor((Math.random() - 0.5) * 80)),
        dailyPlayCount: b.dailyPlayCount + (Math.random() > 0.85 ? 1 : 0),
        priceLevel: newPriceLevel,
        currentPrice,
      };
    });
    set({ billboards: updated });

    updated.filter(b => b.status === 'fault' && !autoWorkOrderCreated.has(b.id)).forEach(b => {
      import('./useWorkOrderStore').then(({ useWorkOrderStore }) => {
        const ws = useWorkOrderStore.getState();
        const existing = ws.workOrders.find(w => w.billboardId === b.id && w.type === 'repair' && w.status !== 'completed' && w.status !== 'cancelled');
        if (!existing) {
          const orderId = ws.createRepairOrder(
            b.id,
            b.name,
            `${b.name} 故障维修`,
            `系统自动检测：设备心跳检测失败超过30分钟，自动生成维修工单并推荐最近维护人员`,
            'urgent',
          );
          ws.assignOrder(orderId, 'tech-1', '赵维修');
          get().markAutoWorkOrderCreated(b.id);
        }
      });
    });
  },
}));
