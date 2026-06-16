import { create } from 'zustand';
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
  createRepairOrder: (billboardId: string, billboardName: string, title: string, description: string, priority: Priority) => void;
}

export const useWorkOrderStore = create<WorkOrderState>((set, get) => ({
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
    const currentUser = useAuthStore.getState().currentUser;
    if (!currentUser) return;
    const newOrder: WorkOrder = {
      id: `wo-${Date.now()}`,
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
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action: '创建维修工单',
      targetType: 'workorder',
      targetId: newOrder.id,
      details: `${billboardName} - ${title}`,
      facialVerified: useAuthStore.getState().facialVerified,
    });
  },
}));
