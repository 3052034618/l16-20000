import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart2, TrendingUp, Calendar, Download, Filter, Search,
  DollarSign, Play, Users, Wrench, Eye, ChevronDown, AlertTriangle,
} from 'lucide-react';
import { useReportStore } from '@/stores/useReportStore';
import { useSceneStore } from '@/stores/useSceneStore';
import { useContractStore } from '@/stores/useContractStore';
import PageShell from '@/components/PageShell';
import ReactECharts from 'echarts-for-react';

const areaMap: Record<string, string> = { commercial: '商业区', mainroad: '主干道', community: '社区', center: '监管中心' };

function getQuarterMonths(quarter: number): number[] {
  const start = (quarter - 1) * 3 + 1;
  return [start, start + 1, start + 2];
}

export default function ReportCenter() {
  const { selectedQuarter, setSelectedQuarter, selectedYear, setSelectedYear, exportQuarterlyReport, playStats, getStatsForBillboard } = useReportStore();
  const { billboards } = useSceneStore();
  const { isContractExpired } = useContractStore();
  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('all');

  const years = [2024, 2025, 2026];
  const quarters = [1, 2, 3, 4];
  const areaOptions: { key: string; label: string }[] = [
    { key: 'all', label: '全部区域' },
    { key: 'commercial', label: '商业区' },
    { key: 'mainroad', label: '主干道' },
    { key: 'community', label: '社区' },
    { key: 'center', label: '监管中心' },
  ];

  const filteredBBs = useMemo(() => {
    let list = billboards;
    if (areaFilter !== 'all') list = list.filter((b) => b.area === areaFilter);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((b) => b.code.toLowerCase().includes(q) || b.name.toLowerCase().includes(q));
    }
    return list;
  }, [billboards, areaFilter, search]);

  const activeBBs = useMemo(() => filteredBBs.filter(b => !isContractExpired(b.id)), [filteredBBs, isContractExpired]);
  const expiredBBs = useMemo(() => filteredBBs.filter(b => isContractExpired(b.id)), [filteredBBs, isContractExpired]);

  const reportData = useMemo(() => {
    let totalPlays = 0;
    let totalDuration = 0;
    let totalRevenue = 0;
    let totalFaults = 0;
    let totalViews = 0;
    const quarterMonths = getQuarterMonths(selectedQuarter);
    const daysInQuarter = quarterMonths.reduce((sum, m) => sum + new Date(selectedYear, m, 0).getDate(), 0);

    activeBBs.forEach((b) => {
      const s = getStatsForBillboard(b.id);
      if (s) {
        const hourlyPlaysPerDay = s.hourlyPlays.reduce((a, c) => a + c, 0);
        totalPlays += Math.floor(hourlyPlaysPerDay * daysInQuarter * (0.9 + selectedQuarter * 0.05));
        totalDuration += Math.floor(hourlyPlaysPerDay * daysInQuarter * 0.015 * 3600);
        totalRevenue += Math.floor(s.revenue * (daysInQuarter / 30) * (0.9 + selectedQuarter * 0.05));
        totalFaults += Math.min(s.faultCount * selectedQuarter, 15);
        totalViews += Math.floor(s.estimatedViews * (daysInQuarter / 30));
      } else {
        totalPlays += b.dailyPlayCount * daysInQuarter;
        totalRevenue += b.currentPrice * daysInQuarter;
        totalViews += b.realtimePedestrians * daysInQuarter * 3;
        totalFaults += Math.floor(Math.random() * 3);
      }
    });
    return { totalPlays, totalDuration, totalRevenue, totalFaults, totalViews, activeCount: activeBBs.length, expiredCount: expiredBBs.length };
  }, [activeBBs, expiredBBs, getStatsForBillboard, selectedQuarter, selectedYear]);

  const revenueOption = useMemo(() => ({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(13,33,55,0.95)', borderColor: 'rgba(0,212,255,0.3)', textStyle: { color: '#E2E8F0', fontSize: 11 } },
    legend: { data: ['播放收入', '播放次数'], textStyle: { color: '#94A3B8', fontSize: 11 }, top: 0 },
    grid: { left: 45, right: 45, top: 35, bottom: 25 },
    xAxis: { type: 'category', data: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
      axisLine: { lineStyle: { color: 'rgba(0,212,255,0.2)' } }, axisLabel: { color: '#64748B', fontSize: 10 } },
    yAxis: [
      { type: 'value', name: '收入(万)', nameTextStyle: { color: '#00E396', fontSize: 10 }, splitLine: { lineStyle: { color: 'rgba(0,212,255,0.08)' } }, axisLabel: { color: '#64748B', fontSize: 10 } },
      { type: 'value', name: '次数(千)', nameTextStyle: { color: '#00D4FF', fontSize: 10 }, axisLabel: { color: '#64748B', fontSize: 10 } },
    ],
    series: [
      { name: '播放收入', type: 'bar', barWidth: '35%',
        data: [85, 102, 118, 125, 140, 155, 168, 158, 172, 185, 200, 218].map((v) => v * (1 + (selectedQuarter - 1) * 0.05)),
        itemStyle: { borderRadius: [4, 4, 0, 0], color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [
          { offset: 0, color: 'rgba(0,227,150,0.9)' }, { offset: 1, color: 'rgba(0,227,150,0.2)' },
        ] } } },
      { name: '播放次数', type: 'line', smooth: true, yAxisIndex: 1,
        data: [120, 145, 168, 180, 195, 210, 228, 215, 232, 248, 265, 280],
        itemStyle: { color: '#00D4FF' }, lineStyle: { width: 2 },
        areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [
          { offset: 0, color: 'rgba(0,212,255,0.35)' }, { offset: 1, color: 'rgba(0,212,255,0)' },
        ] } } },
    ],
  }), [selectedQuarter]);

  const top10Option = useMemo(() => {
    const top = [...activeBBs].sort((a, b) => b.currentPrice - a.currentPrice).slice(0, 8).reverse();
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', backgroundColor: 'rgba(13,33,55,0.95)', borderColor: 'rgba(0,212,255,0.3)', textStyle: { color: '#E2E8F0', fontSize: 11 }, axisPointer: { type: 'shadow' } },
      grid: { left: 100, right: 40, top: 10, bottom: 20 },
      xAxis: { type: 'value', splitLine: { lineStyle: { color: 'rgba(0,212,255,0.08)' } }, axisLabel: { color: '#64748B', fontSize: 10 } },
      yAxis: { type: 'category', data: top.map((b) => b.code), axisLine: { lineStyle: { color: 'rgba(0,212,255,0.2)' } }, axisLabel: { color: '#94A3B8', fontSize: 10, width: 80, overflow: 'truncate' } },
      series: [{
        type: 'bar', barWidth: '55%', data: top.map((b) => b.currentPrice),
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: (p: any) => {
            const colors = ['#1E88E5', '#43A047', '#FDD835', '#FB8C00', '#E53935'];
            return colors[Math.floor(p.dataIndex / 2) % colors.length];
          },
        },
        label: { show: true, position: 'right', color: '#E2E8F0', fontSize: 10, formatter: (p: any) => '¥' + (p.value / 1000).toFixed(1) + 'k' },
      }],
    };
  }, [activeBBs]);

  const areaPieOption = useMemo(() => {
    const groups: any = { commercial: 0, mainroad: 0, community: 0, center: 0 };
    activeBBs.forEach((b) => {
      const s = getStatsForBillboard(b.id);
      groups[b.area] += s?.revenue || b.currentPrice;
    });
    return {
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item', backgroundColor: 'rgba(13,33,55,0.95)', borderColor: 'rgba(0,212,255,0.3)', textStyle: { color: '#E2E8F0', fontSize: 11 } },
      legend: { orient: 'vertical', left: 0, top: 'center', textStyle: { color: '#94A3B8', fontSize: 11 } },
      series: [{
        type: 'pie', radius: ['40%', '72%'], center: ['68%', '50%'],
        itemStyle: { borderRadius: 6, borderColor: '#0D2137', borderWidth: 2 },
        label: { show: false },
        data: [
          { value: groups.commercial, name: '商业区', itemStyle: { color: '#00D4FF' } },
          { value: groups.mainroad, name: '主干道', itemStyle: { color: '#FFC107' } },
          { value: groups.community, name: '社区', itemStyle: { color: '#FF8C00' } },
          { value: groups.center, name: '监管中心', itemStyle: { color: '#00E396' } },
        ],
      }],
    };
  }, [activeBBs, getStatsForBillboard]);

  const handleExport = () => {
    exportQuarterlyReport(areaFilter, search);
  };

  return (
    <PageShell title="数据报表中心" subtitle="季度播放、收入与故障多维分析与Excel导出">
      <div className="h-full flex flex-col gap-4 p-6">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 p-1 glass-card">
              {years.map((y) => (
                <button key={y} onClick={() => setSelectedYear(y)}
                  className={`px-3 py-1.5 rounded text-xs transition-all ${
                    selectedYear === y ? 'bg-tech-cyan/15 text-tech-cyan border border-tech-cyan/30' : 'text-gray-400 hover:text-white'
                  }`}>
                  {y}年
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1 p-1 glass-card">
              {quarters.map((q) => (
                <button key={q} onClick={() => setSelectedQuarter(q)}
                  className={`px-3 py-1.5 rounded text-xs transition-all ${
                    selectedQuarter === q ? 'bg-heat-yellow/15 text-heat-yellow border border-heat-yellow/40 shadow-[0_0_12px_rgba(255,193,7,0.2)]' : 'text-gray-400 hover:text-white'
                  }`}>
                  Q{q}
                </button>
              ))}
            </div>
            <div className="relative w-44">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
              <select
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value)}
                className="input-field appearance-none pl-9 py-2 pr-8 text-sm cursor-pointer"
              >
                {areaOptions.map((o) => <option key={o.key} value={o.key} style={{ background: '#0D2137' }}>{o.label}</option>)}
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500 pointer-events-none" />
            </div>
            <div className="relative w-44">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索广告牌" className="input-field pl-9 py-2 text-sm" />
            </div>
          </div>
          <button onClick={handleExport} className="btn-primary flex items-center gap-2">
            <Download className="w-4 h-4" /> 导出季度Excel报表
          </button>
        </div>

        <div className="grid grid-cols-5 gap-3">
          {[
            { label: '有效投放数', value: reportData.activeCount, color: 'text-tech-cyan', icon: Eye, sub: `共${filteredBBs.length}个 · ${reportData.expiredCount}个停播` },
            { label: '播放总次数', value: reportData.totalPlays.toLocaleString(), color: 'text-tech-cyan', icon: Play, sub: '仅计有效投放' },
            { label: '总时长(小时)', value: Math.floor(reportData.totalDuration / 3600).toLocaleString(), color: 'text-purple-400', icon: Calendar, sub: '排除停播时段' },
            { label: '预估收入(元)', value: reportData.totalRevenue.toLocaleString(), color: 'text-data-green', icon: DollarSign, sub: '排除停播收入' },
            { label: '故障次数', value: reportData.totalFaults, color: 'text-alert-red', icon: Wrench, sub: '全部广告牌' },
          ].map((s, i) => {
            const I = s.icon;
            return (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="glass-card p-4 relative overflow-hidden">
                <div className={`absolute top-2 right-2 p-1.5 rounded-lg bg-white/5 ${s.color}`}>
                  <I className="w-4 h-4" />
                </div>
                <div className="text-[11px] text-gray-400 mb-1.5">{s.label}</div>
                <div className={`text-2xl font-bold font-mono ${s.color}`}>{s.value}</div>
                <div className="mt-1.5 flex items-center gap-1 text-[10px] text-gray-500">
                  {s.sub}
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-4 flex-1 min-h-0">
          <div className="col-span-2 glass-card p-4 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <div className="section-title"><BarChart2 className="w-4 h-4" /> 月度收入与播放趋势（{selectedYear}年）</div>
              <span className="text-[10px] text-gray-500">Q{selectedQuarter} 数据已高亮</span>
            </div>
            <div className="flex-1 min-h-0">
              <ReactECharts option={revenueOption} style={{ height: '100%', width: '100%' }} />
            </div>
          </div>
          <div className="glass-card p-4 overflow-hidden flex flex-col">
            <div className="section-title mb-2"><DollarSign className="w-4 h-4" /> 价格TOP 8 广告位（有效投放）</div>
            <div className="flex-1 min-h-0">
              <ReactECharts option={top10Option} style={{ height: '100%', width: '100%' }} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 min-h-[260px]">
          <div className="glass-card p-4 overflow-hidden flex flex-col">
            <div className="section-title mb-2"><DollarSign className="w-4 h-4" /> 各区域收入占比</div>
            <div className="flex-1 min-h-0">
              <ReactECharts option={areaPieOption} style={{ height: '100%', width: '100%' }} />
            </div>
          </div>
          <div className="col-span-2 glass-card overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-white/5 section-title flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart2 className="w-4 h-4" /> 广告位明细数据 · {filteredBBs.length}条
              </div>
              {reportData.expiredCount > 0 && (
                <span className="text-[10px] text-warn-orange flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> {reportData.expiredCount}个合同过期停播（收入/播放已排除）
                </span>
              )}
            </div>
            <div className="flex-1 overflow-auto">
              <table className="w-full text-xs">
                <thead className="text-[11px] text-gray-400 bg-space-3/40 sticky top-0">
                  <tr>
                    <th className="text-left px-3 py-2 font-medium">编号</th>
                    <th className="text-left px-3 py-2 font-medium">广告牌名称</th>
                    <th className="text-left px-3 py-2 font-medium">区域</th>
                    <th className="text-right px-3 py-2 font-medium">运营方</th>
                    <th className="text-right px-3 py-2 font-medium">播放次数</th>
                    <th className="text-right px-3 py-2 font-medium">人流覆盖</th>
                    <th className="text-right px-3 py-2 font-medium">单价(元/日)</th>
                    <th className="text-right px-3 py-2 font-medium">状态</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBBs.slice(0, 30).map((b, i) => {
                    const expired = isContractExpired(b.id);
                    const [statusColor, statusLabel] = expired
                      ? ['text-warn-orange', '停播']
                      : b.status === 'online' ? ['text-data-green', '在线']
                      : b.status === 'fault' ? ['text-alert-red', '故障']
                      : b.status === 'maintenance' ? ['text-heat-yellow', '维护']
                      : ['text-gray-500', '离线'];
                    return (
                      <motion.tr key={b.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.01 }}
                        className={`border-b border-white/5 hover:bg-tech-cyan/5 transition-colors ${expired ? 'opacity-60' : ''}`}>
                        <td className="px-3 py-2 font-mono text-tech-cyan">{b.code}</td>
                        <td className="px-3 py-2 text-white max-w-[200px] truncate">{b.name}</td>
                        <td className="px-3 py-2 text-gray-300">{areaMap[b.area]}</td>
                        <td className="px-3 py-2 text-right text-gray-300">{b.operatorName}</td>
                        <td className="px-3 py-2 text-right font-mono text-tech-cyan">
                          {expired ? <span className="text-warn-orange">-</span> : b.dailyPlayCount.toLocaleString()}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-heat-yellow">
                          {expired ? <span className="text-warn-orange">-</span> : b.realtimePedestrians.toLocaleString()}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-data-green">
                          {expired ? <span className="text-warn-orange">-</span> : `¥${b.currentPrice.toLocaleString()}`}
                        </td>
                        <td className={`px-3 py-2 text-right ${statusColor} ${expired ? 'flex items-center justify-end gap-1' : ''}`}>
                          {expired && <AlertTriangle className="w-3 h-3" />}
                          {statusLabel}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
