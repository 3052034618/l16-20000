import { create } from 'zustand';
import { persist } from 'zustand/middleware';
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
  markExpired: (id: string) => void;
  checkExpirations: () => { needRenewal: Contract[]; expired: Contract[] };
  isContractExpired: (billboardId: string) => boolean;
}

export const useContractStore = create<ContractState>()(
  persist(
    (set, get) => ({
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

      markExpired: (id) => {
        set(s => ({
          contracts: s.contracts.map(c =>
            c.id === id ? { ...c, status: 'expired' as const } : c
          ),
        }));
      },

      checkExpirations: () => {
        const today = new Date();
        const needRenewal: Contract[] = [];
        const expired: Contract[] = [];
        for (const c of get().contracts) {
          const diff = differenceInDays(new Date(c.endDate), today);
          if (diff < 0 && c.status !== 'expired' && c.status !== 'terminated') {
            expired.push(c);
          } else if (diff >= 0 && diff <= 30 && c.status === 'active') {
            needRenewal.push(c);
          }
        }
        for (const c of expired) {
          get().markExpired(c.id);
        }
        return { needRenewal, expired };
      },

      isContractExpired: (billboardId: string) => {
        const contract = get().contracts.find(c => c.billboardId === billboardId);
        if (!contract) return false;
        return contract.status === 'expired' || contract.status === 'terminated';
      },
    }),
    {
      name: 'ad-contract-store',
      partialize: (state) => ({ contracts: state.contracts }),
    },
  ),
);
