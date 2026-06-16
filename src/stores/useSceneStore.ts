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
  droneInspected: Set<string>;
  setCurrentView: (view: SceneView) => void;
  setSelectedBillboard: (id: string | null) => void;
  setHoveredBillboard: (id: string | null) => void;
  toggleHeatmap: () => void;
  togglePriceColor: () => void;
  toggleLabels: () => void;
  toggleCruise: () => void;
  setCruiseSpeed: (speed: number) => void;
  updateRealTimeData: () => void;
  ensureAutoWorkOrders: () => void;
  markAutoWorkOrderCreated: (billboardId: string) => void;
  markDroneInspected: (billboardId: string) => void;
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
  droneInspected: new Set<string>(),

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
  markDroneInspected: (billboardId) => {
    const s = get().droneInspected;
    const next = new Set(s);
    next.add(billboardId);
    set({ droneInspected: next });
  },

  ensureAutoWorkOrders: () => {
    const { billboards, autoWorkOrderCreated, droneInspected } = get();

    import('./useWorkOrderStore').then(({ useWorkOrderStore }) => {
      const ws = useWorkOrderStore.getState();

      billboards.filter(b => b.status === 'fault' && !autoWorkOrderCreated.has(b.id)).forEach(b => {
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
        }
        get().markAutoWorkOrderCreated(b.id);
      });

      const onlineBBs = billboards.filter(b => b.status === 'online' && !droneInspected.has(b.id));
      if (onlineBBs.length > 0) {
        const target = onlineBBs[Math.floor(Math.random() * Math.min(3, onlineBBs.length))];
        const integrity = 55 + Math.floor(Math.random() * 30);
        if (integrity < 80) {
          const existing = ws.workOrders.find(w => w.billboardId === target.id && w.type === 'rectify' && w.status !== 'completed' && w.status !== 'cancelled');
          if (!existing) {
            const orderId = ws.createRectifyOrder(
              target.id,
              target.name,
              `${target.name} 巡检整改`,
              `无人机巡检发现画面不完整（完整性${integrity}%），系统自动生成整改工单并推荐最近维护人员`,
              'high',
              {
                flightTime: new Date(),
                imageIntegrity: integrity,
                issues: integrity < 60
                  ? ['屏幕大面积黑屏', '画面严重缺失', '背光模组异常']
                  : ['屏幕局部黑屏', '画面显示不完整'],
                photos: [
                  `https://picsum.photos/seed/drone${target.id}a/400/225`,
                  `https://picsum.photos/seed/drone${target.id}b/400/225`,
                ],
              },
            );
            ws.assignOrder(orderId, 'tech-2', '钱工程');
          }
        }
        get().markDroneInspected(target.id);
      }
    });
  },

  updateRealTimeData: () => {
    const { billboards } = get();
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

    get().ensureAutoWorkOrders();
  },
}));
