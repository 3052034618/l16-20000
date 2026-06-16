import { create } from 'zustand';
import type { PlayStats } from '@/types';
import { mockPlayStats } from '@/data/mockData';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { useAuthStore } from './useAuthStore';
import { addLog } from './useLogStore';
import { useSceneStore } from './useSceneStore';
import { useContractStore } from './useContractStore';

interface ReportState {
  playStats: PlayStats[];
  selectedQuarter: number;
  selectedYear: number;
  selectedArea: string;
  setSelectedQuarter: (q: number) => void;
  setSelectedYear: (y: number) => void;
  setSelectedArea: (a: string) => void;
  getStatsForBillboard: (id: string) => PlayStats | undefined;
  exportQuarterlyReport: (areaFilter: string, searchQuery?: string) => void;
}

function getQuarterMonths(quarter: number): number[] {
  const start = (quarter - 1) * 3 + 1;
  return [start, start + 1, start + 2];
}

function generateQuarterlyStats(stats: PlayStats | undefined, billboard: any, quarter: number, year: number) {
  const quarterMonths = getQuarterMonths(quarter);
  const daysInQuarter = quarterMonths.reduce((sum, m) => {
    return sum + new Date(year, m, 0).getDate();
  }, 0);

  if (!stats) {
    const basePlaysPerDay = billboard.dailyPlayCount || 50;
    const basePrice = billboard.currentPrice || 500;
    const totalPlays = basePlaysPerDay * daysInQuarter;
    const totalDuration = totalPlays * 0.015 * 3600;
    const revenue = basePrice * daysInQuarter;
    return { totalPlays, totalDuration, revenue, faultCount: Math.floor(Math.random() * 3), estimatedViews: billboard.realtimePedestrians * daysInQuarter * 3 };
  }

  const hourlyPlaysPerDay = stats.hourlyPlays.reduce((a, b) => a + b, 0);
  const totalPlays = Math.floor(hourlyPlaysPerDay * daysInQuarter * (0.9 + quarter * 0.05));
  const totalDuration = totalPlays * 0.015 * 3600;
  const revenue = stats.revenue * (daysInQuarter / 30) * (0.9 + quarter * 0.05);
  const faultCount = stats.faultCount * quarter;
  const estimatedViews = stats.estimatedViews * (daysInQuarter / 30);

  return { totalPlays, totalDuration, revenue: Math.floor(revenue), faultCount: Math.min(faultCount, 15), estimatedViews: Math.floor(estimatedViews) };
}

const areaNameMap: Record<string, string> = { commercial: '商业区', mainroad: '主干道', community: '社区', center: '监管中心' };

export const useReportStore = create<ReportState>((set, get) => ({
  playStats: mockPlayStats,
  selectedQuarter: Math.ceil((new Date().getMonth() + 1) / 3),
  selectedYear: new Date().getFullYear(),
  selectedArea: 'all',

  setSelectedQuarter: (q) => set({ selectedQuarter: q }),
  setSelectedYear: (y) => set({ selectedYear: y }),
  setSelectedArea: (a) => set({ selectedArea: a }),

  getStatsForBillboard: (id) => get().playStats.find(s => s.billboardId === id),

  exportQuarterlyReport: (areaFilter, searchQuery = '') => {
    const currentUser = useAuthStore.getState().currentUser;
    if (!currentUser) return;
    const { selectedQuarter, selectedYear } = get();
    const billboards = useSceneStore.getState().billboards;
    const { isContractExpired } = useContractStore.getState();

    let filteredBBs = [...billboards];
    if (areaFilter !== 'all') {
      filteredBBs = filteredBBs.filter(b => b.area === areaFilter);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filteredBBs = filteredBBs.filter(b =>
        b.code.toLowerCase().includes(q) || b.name.toLowerCase().includes(q)
      );
    }

    const quarterMonths = getQuarterMonths(selectedQuarter);
    const quarterLabel = `Q${selectedQuarter}(${quarterMonths.map(m => m + '月').join('-')})`;

    const header = [
      '广告牌编号', '广告牌名称', '所属区域', '运营方',
      `Q${selectedQuarter}播放时长(小时)`, `Q${selectedQuarter}播放次数`,
      `Q${selectedQuarter}预估观看人次`, `Q${selectedQuarter}收入(元)`,
      `Q${selectedQuarter}故障次数`, '合同状态', '播放状态',
    ];
    const rows = filteredBBs.map(bb => {
      const stats = get().playStats.find(s => s.billboardId === bb.id);
      const contractExpired = isContractExpired(bb.id);
      const qStats = generateQuarterlyStats(stats, bb, selectedQuarter, selectedYear);

      if (contractExpired) {
        return [
          bb.code,
          bb.name,
          areaNameMap[bb.area],
          bb.operatorName,
          '0（合同过期停播）',
          '0',
          '0',
          '0',
          qStats.faultCount,
          '已过期',
          '停播',
        ];
      }

      return [
        bb.code,
        bb.name,
        areaNameMap[bb.area],
        bb.operatorName,
        (qStats.totalDuration / 3600).toFixed(1),
        qStats.totalPlays.toLocaleString(),
        qStats.estimatedViews.toLocaleString(),
        qStats.revenue.toLocaleString(),
        qStats.faultCount,
        '有效',
        bb.status === 'online' ? '在线' : bb.status === 'fault' ? '故障' : bb.status === 'maintenance' ? '维护' : '离线',
      ];
    });

    const activeBBs = filteredBBs.filter(b => !isContractExpired(b.id));
    const totalActivePlays = activeBBs.reduce((sum, bb) => {
      const stats = get().playStats.find(s => s.billboardId === bb.id);
      const q = generateQuarterlyStats(stats, bb, selectedQuarter, selectedYear);
      return sum + q.totalPlays;
    }, 0);
    const totalActiveRevenue = activeBBs.reduce((sum, bb) => {
      const stats = get().playStats.find(s => s.billboardId === bb.id);
      const q = generateQuarterlyStats(stats, bb, selectedQuarter, selectedYear);
      return sum + q.revenue;
    }, 0);
    const totalActiveDuration = activeBBs.reduce((sum, bb) => {
      const stats = get().playStats.find(s => s.billboardId === bb.id);
      const q = generateQuarterlyStats(stats, bb, selectedQuarter, selectedYear);
      return sum + q.totalDuration;
    }, 0);
    const totalFaults = filteredBBs.reduce((sum, bb) => {
      const stats = get().playStats.find(s => s.billboardId === bb.id);
      const q = generateQuarterlyStats(stats, bb, selectedQuarter, selectedYear);
      return sum + q.faultCount;
    }, 0);

    const ws = XLSX.utils.aoa_to_sheet([
      [`${selectedYear}年${quarterLabel} 户外广告投放季度报表`],
      [`报表范围: ${areaFilter === 'all' ? '全部区域' : areaNameMap[areaFilter] || '全部区域'}${searchQuery ? ` · 搜索: "${searchQuery}"` : ''}`],
      [`生成时间: ${new Date().toLocaleString()}`],
      [`说明: 合同过期停播的广告牌播放时长/次数/收入均计为0，不纳入有效投放统计`],
      [],
      header,
      ...rows,
    ]);
    ws['!cols'] = [
      { wch: 15 }, { wch: 25 }, { wch: 10 }, { wch: 15 },
      { wch: 18 }, { wch: 14 }, { wch: 16 }, { wch: 14 },
      { wch: 14 }, { wch: 10 }, { wch: 10 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '季度投放明细');

    const summaryData = [
      [`${selectedYear}年${quarterLabel} 汇总统计`, ''],
      [],
      ['筛选条件', ''],
      ['年份', `${selectedYear}`],
      ['季度', `Q${selectedQuarter}`],
      ['区域', areaFilter === 'all' ? '全部区域' : areaNameMap[areaFilter]],
      ['搜索关键词', searchQuery || '无'],
      [],
      ['基本统计', ''],
      ['广告牌总数', filteredBBs.length],
      ['有效投放数（合同有效）', activeBBs.length],
      ['合同过期停播数', filteredBBs.length - activeBBs.length],
      [],
      ['投放统计（仅合同有效广告牌）', ''],
      ['季度总播放次数', totalActivePlays.toLocaleString()],
      ['季度总播放时长(小时)', (totalActiveDuration / 3600).toFixed(1)],
      ['季度总收入(元)', totalActiveRevenue.toLocaleString()],
      ['季度故障总次数', totalFaults],
      ['平均单牌收入(元)', activeBBs.length > 0 ? Math.floor(totalActiveRevenue / activeBBs.length).toLocaleString() : '0'],
      ['平均单牌播放次数', activeBBs.length > 0 ? Math.floor(totalActivePlays / activeBBs.length).toLocaleString() : '0'],
      [],
      ['区域分布', ''],
      ...['commercial', 'mainroad', 'community', 'center'].map(area => {
        const areaActiveBBs = activeBBs.filter(b => b.area === area);
        const areaRev = areaActiveBBs.reduce((sum, bb) => {
          const stats = get().playStats.find(s => s.billboardId === bb.id);
          const q = generateQuarterlyStats(stats, bb, selectedQuarter, selectedYear);
          return sum + q.revenue;
        }, 0);
        return [
          areaNameMap[area],
          `${areaActiveBBs.length}个 · ¥${areaRev.toLocaleString()}`,
        ];
      }),
    ];
    const ws2 = XLSX.utils.aoa_to_sheet(summaryData);
    ws2['!cols'] = [{ wch: 30 }, { wch: 25 }];
    XLSX.utils.book_append_sheet(wb, ws2, '汇总统计');

    const areaSuffix = areaFilter === 'all' ? '' : `_${areaNameMap[areaFilter]}`;
    const searchSuffix = searchQuery ? `_搜索${searchQuery}` : '';
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, `户外广告季度报表_${selectedYear}Q${selectedQuarter}${areaSuffix}${searchSuffix}.xlsx`);

    addLog({
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action: '导出季度报表',
      targetType: 'report',
      details: `${selectedYear}Q${selectedQuarter} ${areaFilter === 'all' ? '全部区域' : areaNameMap[areaFilter]}${searchQuery ? ` 搜索:${searchQuery}` : ''} 报表导出 (${filteredBBs.length}条)`,
      facialVerified: useAuthStore.getState().facialVerified,
    });
  },
}));
