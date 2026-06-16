import { create } from 'zustand';
import type { Contract } from '@/types';
import { mockContracts } from '@/data/mockData';
import { useAuthStore } from './useAuthStore';
import { addLog } from './useLogStore';
import { differenceInDays } from 'date-fns';

interface ContractState {
  contracts: Contract[];
  filterStatus: string;
  setFilterStatus: (s: string) => void;
  renewContract: (id: string, days: number) => void;
  checkExpirations: () => { needRenewal: Contract[]; expired: Contract[] };
}

export const useContractStore = create<ContractState>((set, get) => ({
  contracts: mockContracts,
  filterStatus: 'all',

  setFilterStatus: (s) => set({ filterStatus: s }),

  renewContract: (id, days) => {
    const currentUser = useAuthStore.getState().currentUser;
    if (!currentUser) return;
    set(s => ({
      contracts: s.contracts.map(c => {
        if (c.id !== id) return c;
        const newEnd = new Date(c.endDate);
        newEnd.setDate(newEnd.getDate() + days);
        return {
          ...c,
          endDate: newEnd,
          status: 'active' as const,
          reminderSent: false,
          amount: c.amount + Math.floor(c.amount * days / 365),
        };
      }),
    }));
    addLog({
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action: '合同续签',
      targetType: 'contract',
      targetId: id,
      details: `续签${days}天`,
      facialVerified: useAuthStore.getState().facialVerified,
    });
  },

  checkExpirations: () => {
    const today = new Date();
    const needRenewal: Contract[] = [];
    const expired: Contract[] = [];
    for (const c of get().contracts) {
      const diff = differenceInDays(c.endDate, today);
      if (diff < 0 && c.status !== 'expired') expired.push(c);
      else if (diff >= 0 && diff <= 30 && c.status === 'active') needRenewal.push(c);
    }
    return { needRenewal, expired };
  },
}));
