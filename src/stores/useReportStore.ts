import { create } from 'zustand';
import type { PlayStats } from '@/types';
import { mockPlayStats } from '@/data/mockData';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { useAuthStore } from './useAuthStore';
import { addLog } from './useLogStore';
import { useSceneStore } from './useSceneStore';

interface ReportState {
  playStats: PlayStats[];
  selectedQuarter: number;
  selectedYear: number;
  setSelectedQuarter: (q: number) => void;
  setSelectedYear: (y: number) => void;
  getStatsForBillboard: (id: string) => PlayStats | undefined;
  exportQuarterlyReport: () => void;
}

export const useReportStore = create<ReportState>((set, get) => ({
  playStats: mockPlayStats,
  selectedQuarter: Math.ceil((new Date().getMonth() + 1) / 3),
  selectedYear: new Date().getFullYear(),

  setSelectedQuarter: (q) => set({ selectedQuarter: q }),
  setSelectedYear: (y) => set({ selectedYear: y }),

  getStatsForBillboard: (id) => get().playStats.find(s => s.billboardId === id),

  exportQuarterlyReport: () => {
    const currentUser = useAuthStore.getState().currentUser;
    if (!currentUser) return;
    const { selectedQuarter, selectedYear } = get();
    const billboards = useSceneStore.getState().billboards;
    
    const header = ['广告牌编号', '广告牌名称', '所属区域', '运营方', '播放总时长(小时)', '播放总次数', '预估观看人次', '收入(元)', '故障次数'];
    const rows = billboards.map(bb => {
      const stats = get().playStats.find(s => s.billboardId === bb.id);
      const totalPlays = stats ? stats.hourlyPlays.reduce((a, b) => a + b, 0) : 0;
      return [
        bb.code,
        bb.name,
        { commercial: '商业区', mainroad: '主干道', community: '社区', center: '监管中心' }[bb.area],
        bb.operatorName,
        stats ? (stats.totalDuration / 3600).toFixed(1) : '0',
        totalPlays,
        stats ? stats.estimatedViews.toLocaleString() : '0',
        stats ? stats.revenue.toLocaleString() : '0',
        stats ? stats.faultCount : 0,
      ];
    });

    const ws = XLSX.utils.aoa_to_sheet([
      [`Q${selectedQuarter} ${selectedYear} 户外广告投放季度报表`],
      [`生成时间: ${new Date().toLocaleString()}`],
      [],
      header,
      ...rows,
    ]);
    ws['!cols'] = [{ wch: 15 }, { wch: 25 }, { wch: 10 }, { wch: 15 }, { wch: 14 }, { wch: 12 }, { wch: 14 }, { wch: 12 }, { wch: 10 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '广告投放统计');

    const summaryData = [
      ['汇总统计', ''],
      ['广告牌总数', billboards.length],
      ['在线广告牌', billboards.filter(b => b.status === 'online').length],
      ['故障广告牌', billboards.filter(b => b.status === 'fault').length],
      ['总播放次数', rows.reduce((a, r) => a + Number(r[5]), 0)],
      ['总收入(元)', rows.reduce((a, r) => a + Number(String(r[7]).replace(/,/g, '')), 0).toLocaleString()],
    ];
    const ws2 = XLSX.utils.aoa_to_sheet(summaryData);
    ws2['!cols'] = [{ wch: 20 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(wb, ws2, '汇总统计');

    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, `户外广告季度报表_${selectedYear}Q${selectedQuarter}.xlsx`);

    addLog({
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action: '导出季度报表',
      targetType: 'report',
      details: `${selectedYear}Q${selectedQuarter} 报表导出`,
      facialVerified: useAuthStore.getState().facialVerified,
    });
  },
}));
