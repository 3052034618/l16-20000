import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AdvertContent, ReviewRecord } from '@/types';
import { mockContents } from '@/data/mockData';
import { useAuthStore } from './useAuthStore';
import { addLog } from './useLogStore';

interface ContentState {
  contents: AdvertContent[];
  filterStatus: string;
  searchQuery: string;
  setFilterStatus: (s: string) => void;
  setSearchQuery: (q: string) => void;
  uploadContent: (data: Partial<AdvertContent>) => void;
  firstReview: (id: string, approved: boolean, comments: string) => void;
  finalReview: (id: string, approved: boolean, comments: string) => void;
  removeViolation: (id: string, reason: string) => void;
}

export const useContentStore = create<ContentState>()(
  persist(
    (set, get) => ({
      contents: mockContents,
      filterStatus: 'all',
      searchQuery: '',

      setFilterStatus: (s) => set({ filterStatus: s }),
      setSearchQuery: (q) => set({ searchQuery: q }),

      uploadContent: (data) => {
        const currentUser = useAuthStore.getState().currentUser;
        if (!currentUser) return;
        const newContent: AdvertContent = {
          id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: data.title || '新素材',
          advertiserId: currentUser.id,
          advertiserName: currentUser.name,
          mediaUrl: data.mediaUrl || `https://picsum.photos/seed/${Date.now()}/800/450`,
          mediaType: data.mediaType || 'image',
          thumbnail: data.thumbnail || `https://picsum.photos/seed/${Date.now()}/200/100`,
          status: 'pending',
          submitTime: new Date(),
          assignedSlots: [],
        };
        set(s => ({ contents: [newContent, ...s.contents] }));
        addLog({
          userId: currentUser.id,
          userName: currentUser.name,
          userRole: currentUser.role,
          action: '上传素材',
          targetType: 'content',
          targetId: newContent.id,
          details: `上传素材: ${newContent.title}`,
          facialVerified: useAuthStore.getState().facialVerified,
        });
      },

      firstReview: (id, approved, comments) => {
        const currentUser = useAuthStore.getState().currentUser;
        if (!currentUser || currentUser.role !== 'operator') return;
        const record: ReviewRecord = {
          reviewerId: currentUser.id,
          reviewerName: currentUser.name,
          reviewTime: new Date(),
          approved,
          comments,
        };
        set(s => ({
          contents: s.contents.map(c =>
            c.id === id
              ? {
                  ...c,
                  firstReview: record,
                  status: approved ? 'approved_first' : 'rejected',
                }
              : c
          ),
        }));
        addLog({
          userId: currentUser.id,
          userName: currentUser.name,
          userRole: currentUser.role,
          action: approved ? '初审通过' : '初审退回',
          targetType: 'content',
          targetId: id,
          details: comments,
          facialVerified: useAuthStore.getState().facialVerified,
        });
      },

      finalReview: (id, approved, comments) => {
        const currentUser = useAuthStore.getState().currentUser;
        if (!currentUser || currentUser.role !== 'regulator') return;
        const content = get().contents.find(c => c.id === id);
        if (!content) return;

        const record: ReviewRecord = {
          reviewerId: currentUser.id,
          reviewerName: currentUser.name,
          reviewTime: new Date(),
          approved,
          comments,
        };
        const assignedSlots = approved
          ? [
              {
                date: new Date().toISOString().slice(0, 10),
                startHour: 8,
                endHour: 22,
                billboardId: 'bb-com-0',
              },
            ]
          : [];

        set(s => ({
          contents: s.contents.map(c =>
            c.id === id
              ? {
                  ...c,
                  finalReview: record,
                  status: approved ? 'approved_final' : 'rejected',
                  assignedSlots,
                }
              : c
          ),
        }));
        addLog({
          userId: currentUser.id,
          userName: currentUser.name,
          userRole: currentUser.role,
          action: approved ? '终审通过-已分配播放时段' : '终审退回',
          targetType: 'content',
          targetId: id,
          details: comments,
          facialVerified: useAuthStore.getState().facialVerified,
        });
      },

      removeViolation: (id, reason) => {
        const currentUser = useAuthStore.getState().currentUser;
        if (!currentUser) return;
        set(s => ({
          contents: s.contents.map(c =>
            c.id === id
              ? {
                  ...c,
                  status: 'removed',
                  violationRecord: {
                    id: `v-${Date.now()}`,
                    contentId: id,
                    type: 'illegal_content',
                    description: reason,
                    detectTime: new Date(),
                    removed: true,
                    handlerId: currentUser.id,
                  },
                }
              : c
          ),
        }));
        addLog({
          userId: currentUser.id,
          userName: currentUser.name,
          userRole: currentUser.role,
          action: '违规下架',
          targetType: 'content',
          targetId: id,
          details: reason,
          facialVerified: useAuthStore.getState().facialVerified,
        });
      },
    }),
    {
      name: 'ad-content-store',
      partialize: (state) => ({ contents: state.contents }),
    },
  ),
);
