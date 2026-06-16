import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { WorkOrder, Priority } from '@/types';
import { mockWorkOrders } from '@/data/mockData';
import { useAuthStore } from './useAuthStore';
import { addLog } from './useLogStore';

interface WorkOrderState {
  workOrders: WorkOrder[];
  filterType: string;
  filterStatus: string;
  setFilterType: (t: string) => void;
  setFilterStatus: (s: string) => void;
  assignOrder: (id: string, assigneeId: string, assigneeName: string) => void;
  startProcessing: (id: string) => void;
  completeOrder: (id: string) => void;
  createRepairOrder: (billboardId: string, billboardName: string, title: string, description: string, priority: Priority) => string;
  createRectifyOrder: (billboardId: string, billboardName: string, title: string, description: string, priority: Priority, droneReport?: any) => string;
}

export const useWorkOrderStore = create<WorkOrderState>()(
  persist(
    (set, get) => ({
      workOrders: mockWorkOrders,
      filterType: 'all',
      filterStatus: 'all',

      setFilterType: (t) => set({ filterType: t }),
      setFilterStatus: (s) => set({ filterStatus: s }),

      assignOrder: (id, assigneeId, assigneeName) => {
        const currentUser = useAuthStore.getState().currentUser;
        if (!currentUser) return;
        set(s => ({
          workOrders: s.workOrders.map(w =>
            w.id === id
              ? { ...w, status: 'assigned' as const, assigneeId, assigneeName, assignedTime: new Date() }
              : w
          ),
        }));
        addLog({
          userId: currentUser.id,
          userName: currentUser.name,
          userRole: currentUser.role,
          action: '派单',
          targetType: 'workorder',
          targetId: id,
          details: `派单给：${assigneeName}`,
          facialVerified: useAuthStore.getState().facialVerified,
        });
      },

      startProcessing: (id) => {
        const currentUser = useAuthStore.getState().currentUser;
        if (!currentUser) return;
        set(s => ({
          workOrders: s.workOrders.map(w =>
            w.id === id ? { ...w, status: 'processing' as const } : w
          ),
        }));
        addLog({
          userId: currentUser.id,
          userName: currentUser.name,
          userRole: currentUser.role,
          action: '接单处理',
          targetType: 'workorder',
          targetId: id,
          details: '开始处理工单',
          facialVerified: useAuthStore.getState().facialVerified,
        });
      },

      completeOrder: (id) => {
        const currentUser = useAuthStore.getState().currentUser;
        if (!currentUser) return;
        set(s => ({
          workOrders: s.workOrders.map(w =>
            w.id === id ? { ...w, status: 'completed' as const, completedTime: new Date() } : w
          ),
        }));
        addLog({
          userId: currentUser.id,
          userName: currentUser.name,
          userRole: currentUser.role,
          action: '工单完成',
          targetType: 'workorder',
          targetId: id,
          details: '工单处理完成',
          facialVerified: useAuthStore.getState().facialVerified,
        });
      },

      createRepairOrder: (billboardId, billboardName, title, description, priority) => {
        const newOrder: WorkOrder = {
          id: `wo-${Date.now()}-r`,
          type: 'repair',
          title,
          description,
          priority,
          status: 'created',
          billboardId,
          billboardName,
          createdTime: new Date(),
        };
        set(s => ({ workOrders: [newOrder, ...s.workOrders] }));
        addLog({
          userId: 'system',
          userName: '系统自动',
          userRole: 'operator',
          action: '自动生成维修工单',
          targetType: 'workorder',
          targetId: newOrder.id,
          details: `${billboardName} - ${title}`,
          facialVerified: false,
        });
        return newOrder.id;
      },

      createRectifyOrder: (billboardId, billboardName, title, description, priority, droneReport) => {
        const report = droneReport ? {
          id: `dr-${Date.now()}`,
          billboardId,
          ...droneReport,
        } : undefined;
        const newOrder: WorkOrder = {
          id: `wo-${Date.now()}-d`,
          type: 'rectify',
          title,
          description,
          priority,
          status: 'created',
          billboardId,
          billboardName,
          createdTime: new Date(),
          droneReport: report,
        };
        set(s => ({ workOrders: [newOrder, ...s.workOrders] }));
        addLog({
          userId: 'system',
          userName: '系统自动',
          userRole: 'operator',
          action: '自动生成整改工单',
          targetType: 'workorder',
          targetId: newOrder.id,
          details: `${billboardName} - ${title}`,
          facialVerified: false,
        });
        return newOrder.id;
      },
    }),
    {
      name: 'ad-workorder-store',
      partialize: (state) => ({ workOrders: state.workOrders }),
    },
  ),
);
