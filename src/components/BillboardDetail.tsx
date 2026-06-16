import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, Calendar, Users, Play, DollarSign, AlertTriangle, FileText, BarChart3, Radio, Activity } from 'lucide-react';
import ReactECharts from 'echarts-for-react';
import type { Billboard, Contract } from '@/types';
import { useContractStore } from '@/stores/useContractStore';
import { useReportStore } from '@/stores/useReportStore';
import { differenceInDays, format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

interface BillboardDetailProps {
  billboard: Billboard;
  onClose: () => void;
}

export default function BillboardDetail({ billboard, onClose }: BillboardDetailProps) {
  const { contracts } = useContractStore();
  const { getStatsForBillboard } = useReportStore();
  const stats = getStatsForBillboard(billboard.id);
  const contract: Contract | undefined = useMemo(
    () => contracts.find((c) => c.billboardId === billboard.id),
    [contracts, billboard.id],
  );

  const isContractExpired = contract?.status === 'expired' || contract?.status === 'terminated';
  const effectiveStatus = isContractExpired && billboard.status === 'online' ? 'contract_expired' as any : billboard.status;

  const statusMap: Record<string, { label: string; color: string; bg: string; border: string }> = {
    online: { label: '在线播放', color: 'text-data-green', bg: 'bg-data-green/10', border: 'border-data-green/40' },
    offline: { label: '离线', color: 'text-gray-400', bg: 'bg-gray-400/10', border: 'border-gray-500/40' },
    fault: { label: '故障告警', color: 'text-alert-red', bg: 'bg-alert-red/10', border: 'border-alert-red/40' },
    maintenance: { label: '维护中', color: 'text-heat-yellow', bg: 'bg-heat-yellow/10', border: 'border-heat-yellow/40' },
    contract_expired: { label: '合同过期·停播', color: 'text-alert-red', bg: 'bg-alert-red/10', border: 'border-alert-red/40' },
  };
  const currentStatus = statusMap[effectiveStatus] || statusMap.online;

  const playChartOption = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`);
    const plays = stats?.hourlyPlays || Array.from({ length: 24 }, () => Math.floor(Math.random() * 15) + 2);
    const peds = stats?.hourlyPedestrians || Array.from({ length: 24 }, (_, h) => {
      if (h < 6) return 30;
      if (h >= 7 && h <= 9) return 1500;
      if (h >= 18 && h <= 20) return 2000;
      return 500;
    });

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(13,33,55,0.95)',
        borderColor: 'rgba(0,212,255,0.3)',
        textStyle: { color: '#E2E8F0', fontSize: 11 },
        axisPointer: { type: 'cross', lineStyle: { color: 'rgba(0,212,255,0.3)' } },
      },
      legend: {
        data: ['播放次数', '人流量'],
        textStyle: { color: '#94A3B8', fontSize: 11 },
        top: 0,
        right: 0,
        icon: 'roundRect',
        itemWidth: 12,
        itemHeight: 3,
      },
      grid: { left: 40, right: 20, top: 30, bottom: 24 },
      xAxis: {
        type: 'category',
        data: hours,
        axisLine: { lineStyle: { color: 'rgba(0,212,255,0.2)' } },
        axisLabel: { color: '#64748B', fontSize: 9, interval: 2 },
        axisTick: { show: false },
      },
      yAxis: [
        {
          type: 'value',
          name: '播放',
          nameTextStyle: { color: '#00D4FF', fontSize: 10, padding: [0, 20, 0, 0] },
          splitLine: { lineStyle: { color: 'rgba(0,212,255,0.08)' } },
          axisLabel: { color: '#64748B', fontSize: 9 },
        },
        {
          type: 'value',
          name: '人流',
          nameTextStyle: { color: '#FFC107', fontSize: 10 },
          splitLine: { show: false },
          axisLabel: { color: '#64748B', fontSize: 9 },
        },
      ],
      series: [
        {
          name: '播放次数',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 5,
          data: plays,
          itemStyle: { color: '#00D4FF' },
          lineStyle: { width: 2, color: '#00D4FF' },
          areaStyle: {
            color: {
              type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(0,212,255,0.35)' },
                { offset: 1, color: 'rgba(0,212,255,0)' },
              ],
            },
          },
        },
        {
          name: '人流量',
          type: 'bar',
          yAxisIndex: 1,
          data: peds,
          barWidth: '30%',
          itemStyle: {
            color: {
              type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(255,193,7,0.6)' },
                { offset: 1, color: 'rgba(255,193,7,0.08)' },
              ],
            },
            borderRadius: [3, 3, 0, 0],
          },
        },
      ],
    };
  }, [stats]);

  const daysUntilExpire = contract ? differenceInDays(new Date(contract.endDate), new Date()) : null;
  const isRenewSoon = daysUntilExpire !== null && daysUntilExpire >= 0 && daysUntilExpire <= 30;
  const isExpired = daysUntilExpire !== null && daysUntilExpire < 0;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: -480, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: -480, opacity: 0 }}
        transition={{ type: 'spring', damping: 28, stiffness: 260 }}
        className="absolute left-0 top-0 bottom-0 w-[460px] z-30 flex"
      >
        <div className="flex-1 h-full bg-space-2/95 backdrop-blur-xl border-r border-tech-cyan/20 shadow-[10px_0_40px_rgba(0,0,0,0.4)] flex flex-col">
          <div className="relative px-5 py-4 border-b border-tech-cyan/15">
            <div className="flex items-start justify-between mb-2">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-tech-cyan text-sm">{billboard.code}</span>
                  <span className={`chip ${currentStatus.bg} ${currentStatus.color} border ${currentStatus.border}`}>
                    {currentStatus.label}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-white">{billboard.name}</h2>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg border border-white/10 hover:border-tech-cyan/50 hover:bg-tech-cyan/10 text-gray-400 hover:text-tech-cyan transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-3 text-xs text-gray-400">
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {billboard.area === 'commercial' ? '商业区' : billboard.area === 'mainroad' ? '主干道' : billboard.area === 'community' ? '社区' : '监管中心'}
                · {billboard.lat.toFixed(4)}, {billboard.lng.toFixed(4)}
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <StatCard icon={<Radio className="w-4 h-4" />} label="今日播放" value={`${billboard.dailyPlayCount}`} unit="次" accent="cyan" />
              <StatCard icon={<Users className="w-4 h-4" />} label="实时人流" value={billboard.realtimePedestrians.toLocaleString()} unit="人" accent="yellow" />
              <StatCard icon={<DollarSign className="w-4 h-4" />} label="当前价格" value={`¥${billboard.currentPrice.toLocaleString()}`} unit="/日" accent="green" />
              <StatCard icon={<Play className="w-4 h-4" />} label="尺寸规格" value={`${billboard.size.width}×${billboard.size.height}`} unit="m" accent="purple" />
            </div>

            <div className="glass-card p-4">
              <div className="section-title mb-3">
                <BarChart3 className="w-4 h-4" />
                近 24 小时播放与人流曲线
              </div>
              <div className="h-52">
                <ReactECharts option={playChartOption} style={{ height: '100%', width: '100%' }} />
              </div>
            </div>

            <div className="glass-card p-4">
              <div className="section-title mb-3">
                <Activity className="w-4 h-4" />
                当前播放内容
              </div>
              {isContractExpired ? (
                <div className="p-4 rounded-xl bg-alert-red/5 border border-alert-red/20 text-center">
                  <AlertTriangle className="w-8 h-8 text-alert-red mx-auto mb-2" />
                  <div className="text-alert-red font-medium mb-1">合同已过期 · 已自动停播</div>
                  <div className="text-xs text-gray-400">请续签合同后恢复播放</div>
                </div>
              ) : (
              <div className="flex gap-3">
                <div
                  className="w-28 h-16 rounded-lg flex-shrink-0 flex items-center justify-center text-xs"
                  style={{
                    background: `linear-gradient(135deg, #0D2137, #1E3A5F), url(${billboard.currentContentThumbnail})`,
                    backgroundSize: 'cover',
                    backgroundBlendMode: 'overlay',
                    border: '1px solid rgba(0,212,255,0.3)',
                    boxShadow: '0 0 16px rgba(0,212,255,0.15)',
                  }}
                >
                  <Play className="w-5 h-5 text-tech-cyan" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-white font-medium truncate">{billboard.currentContentTitle}</div>
                  <div className="text-xs text-gray-400 mt-1">运营方: {billboard.operatorName}</div>
                  <div className="mt-2 flex gap-2">
                    <span className="chip bg-tech-cyan/10 text-tech-cyan border border-tech-cyan/30 text-[10px]">LIVE</span>
                    <span className="chip bg-heat-yellow/10 text-heat-yellow border border-heat-yellow/30 text-[10px]">
                      智能排期
                    </span>
                  </div>
                </div>
              </div>
              )}
            </div>

            <div className="glass-card p-4">
              <div className="section-title mb-3">
                <FileText className="w-4 h-4" />
                合同信息
              </div>
              {contract ? (
                <div className="space-y-2.5">
                  <InfoRow label="合同编号" value={<span className="font-mono text-tech-cyan">{contract.id.toUpperCase()}</span>} />
                  <InfoRow label="广告商" value={contract.advertiserName} />
                  <InfoRow label="合同金额" value={<span className="text-data-green font-mono font-bold">¥{contract.amount.toLocaleString()}</span>} />
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <div className="p-2 rounded-lg bg-space-3/40 border border-white/5">
                      <div className="text-[10px] text-gray-500 mb-0.5">开始日期</div>
                      <div className="text-xs text-white font-mono">{format(new Date(contract.startDate), 'yyyy年MM月dd日', { locale: zhCN })}</div>
                    </div>
                    <div
                      className={`p-2 rounded-lg border ${
                        isExpired
                          ? 'bg-alert-red/10 border-alert-red/30'
                          : isRenewSoon
                          ? 'bg-warn-orange/10 border-warn-orange/30 animate-blink-orange'
                          : 'bg-space-3/40 border-white/5'
                      }`}
                    >
                      <div className="text-[10px] text-gray-500 mb-0.5 flex items-center gap-1">
                        {isRenewSoon && !isExpired && <AlertTriangle className="w-3 h-3 text-warn-orange" />}
                        到期日期
                      </div>
                      <div
                        className={`text-xs font-mono font-medium ${
                          isExpired ? 'text-alert-red' : isRenewSoon ? 'text-warn-orange' : 'text-white'
                        }`}
                      >
                        {format(new Date(contract.endDate), 'yyyy年MM月dd日', { locale: zhCN })}
                      </div>
                    </div>
                  </div>
                  <div className="mt-2">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[10px] text-gray-500">合同周期</span>
                      <span className="text-[10px]">
                        {isExpired ? (
                          <span className="text-alert-red">已过期 {Math.abs(daysUntilExpire!)} 天 · 自动停播</span>
                        ) : isRenewSoon ? (
                          <span className="text-warn-orange">剩余 {daysUntilExpire} 天 · 待续签</span>
                        ) : (
                          <span className="text-data-green">剩余 {daysUntilExpire} 天</span>
                        )}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-space-3 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: isExpired
                            ? '100%'
                            : `${Math.max(5, 100 - ((daysUntilExpire || 0) / 365) * 100)}%`,
                        }}
                        transition={{ duration: 0.8 }}
                        className={`h-full rounded-full ${
                          isExpired ? 'bg-alert-red' : isRenewSoon ? 'bg-warn-orange' : 'bg-gradient-to-r from-tech-cyan to-data-green'
                        }`}
                      />
                    </div>
                  </div>
                  {isRenewSoon && !isExpired && (
                    <button className="btn-warn w-full mt-3 text-sm py-2">
                      发起续签申请
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-center py-6 text-gray-500 text-sm">
                  <FileText className="w-10 h-10 mx-auto mb-2 opacity-40" />
                  暂无关联合同
                </div>
              )}
            </div>

            <div className="glass-card p-4">
              <div className="section-title mb-3">维护记录</div>
              <div className="text-xs text-gray-400 space-y-2">
                <div className="flex justify-between">
                  <span>上次维护</span>
                  <span className="text-gray-200 font-mono">
                    {format(new Date(billboard.lastMaintenance), 'yyyy-MM-dd', { locale: zhCN })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>已安全运行</span>
                  <span className="text-data-green font-mono">
                    {differenceInDays(new Date(), new Date(billboard.lastMaintenance))} 天
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

function StatCard({
  icon,
  label,
  value,
  unit,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit: string;
  accent: 'cyan' | 'yellow' | 'green' | 'purple';
}) {
  const colorMap = {
    cyan: 'text-tech-cyan border-tech-cyan/30 bg-tech-cyan/5',
    yellow: 'text-heat-yellow border-heat-yellow/30 bg-heat-yellow/5',
    green: 'text-data-green border-data-green/30 bg-data-green/5',
    purple: 'text-purple-400 border-purple-400/30 bg-purple-400/5',
  };
  return (
    <div className={`glass-card p-3 border ${colorMap[accent]}`}>
      <div className="flex items-center gap-2 text-[11px] text-gray-400 mb-1.5">
        <span className={`p-1 rounded ${colorMap[accent]}`}>{icon}</span>
        {label}
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-lg font-bold font-mono text-white">{value}</span>
        <span className="text-[10px] text-gray-500">{unit}</span>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between items-center py-1 border-b border-white/5 last:border-0">
      <span className="text-xs text-gray-400">{label}</span>
      <span className="text-xs text-white">{value}</span>
    </div>
  );
}
