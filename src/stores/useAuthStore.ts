import { create } from 'zustand';
import type { User, UserRole } from '@/types';
import { mockUsers } from '@/data/mockData';
import { addLog } from './useLogStore';

interface AuthState {
  isAuthenticated: boolean;
  currentUser: User | null;
  facialVerified: boolean;
  facialScanning: boolean;
  selectedRole: UserRole | null;
  login: (role: UserRole, useFacial: boolean, username?: string, password?: string) => Promise<boolean>;
  startFacialScan: () => void;
  cancelFacialScan: () => void;
  logout: () => void;
  setSelectedRole: (role: UserRole) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  isAuthenticated: false,
  currentUser: null,
  facialVerified: false,
  facialScanning: false,
  selectedRole: null,

  setSelectedRole: (role) => set({ selectedRole: role }),

  startFacialScan: () => {
    set({ facialScanning: true });
    setTimeout(() => {
      set({ facialScanning: false, facialVerified: true });
    }, 2500);
  },

  cancelFacialScan: () => set({ facialScanning: false, facialVerified: false }),

  login: async (role, useFacial, username, password) => {
    const foundUser = mockUsers.find(u => u.role === role);
    if (!foundUser) return false;

    await new Promise(r => setTimeout(r, 600));

    const success = useFacial ? get().facialVerified : (username && password && password.length >= 4);

    if (success) {
      const user = { ...foundUser, lastLogin: new Date() };
      set({
        isAuthenticated: true,
        currentUser: user,
        facialVerified: useFacial,
      });
      addLog({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        action: '登录系统',
        targetType: 'system',
        details: useFacial ? '人脸识别登录' : '账号密码登录',
        facialVerified: useFacial,
      });
      return true;
    }
    return false;
  },

  logout: () => {
    const user = get().currentUser;
    if (user) {
      addLog({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        action: '退出登录',
        targetType: 'system',
        details: '用户主动退出',
        facialVerified: get().facialVerified,
      });
    }
    set({
      isAuthenticated: false,
      currentUser: null,
      facialVerified: false,
      selectedRole: null,
    });
  },
}));
