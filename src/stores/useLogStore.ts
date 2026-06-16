import { create } from 'zustand';
import type { OperationLog } from '@/types';
import { mockLogs } from '@/data/mockData';

interface LogState {
  logs: OperationLog[];
  addLog: (entry: Omit<OperationLog, 'id' | 'timestamp' | 'ip'>) => void;
}

const state = {
  logs: [...mockLogs],
};

export const addLog = (entry: Omit<OperationLog, 'id' | 'timestamp' | 'ip'>) => {
  const log: OperationLog = {
    ...entry,
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date(),
    ip: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
  };
  state.logs.unshift(log);
};

export const useLogStore = create<LogState>(() => ({
  logs: state.logs,
  addLog,
}));
