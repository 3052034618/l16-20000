import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle, ShieldAlert, Bell, Eye, Check, X, Search, Filter,
  Clock, MapPin, FileText, Activity, Shield, AlertCircle, Zap, Ban, Wrench, Camera,
} from 'lucide-react';
import { useContentStore } from '@/stores/useContentStore';
import { useWorkOrderStore } from '@/stores/useWorkOrderStore';
import { useSceneStore } from '@/stores/useSceneStore';
import { useContractStore } from '@/stores/useContractStore';
import type { AdvertContent, WorkOrder } from '@/types';
import { format, differenceInDays } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import PageShell from '@/components/PageShell';
import ReactECharts from 'echarts-for-react';

type AlertItem = {
  id: string;
  type: 'violation' | 'fault' | 'expire' | 'unreviewed' | 'drone';
  level: 'urgent' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  time: Date;
  handled: boolean;
  relatedId?: string;
  relatedName?: string;
  workOrderId?: string;
  workOrderStatus?: string;
  assigneeName?: string;
  integrity?: number;
};

export default function MonitorCenter() {
  const { contents, removeViolation } = useContentStore();
  const { workOrders } = useWorkOrderStore();
  const { billboards, ensureAutoWorkOrders } = useSceneStore();
  const { contracts, checkExpirations } = useContractStore();
  const [filterLevel, setFilterLevel] = useState<string>('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    ensureAutoWorkOrders();
  }, [ensureAutoWorkOrders]);

  const alerts: AlertItem[] = useMemo(() => {
    const list: AlertItem[] = [];

    billboards.filter((b) => b.status === 'fault').forEach((b) => {
      const wo = workOrders.find(w => w.billboardId === b.id && w.type === 'repair' && w.status !== 'completed' && w.status !== 'cancelled');
      list.push({
        id: `fault-${b.id}`,
        type: 'fault',
        level: 'urgent',
        title: `${b.name} 设备故障告警`,
        description: wo
          ? wo.status === 'assigned'
            ? `已自动生成维修工单并派单给 ${wo.assigneeName}（距现场${wo.assigneeId === 'tech-1' ? '300m' : '800m+'}）`
            : wo.status === 'processing'
            ? `维修工单处理中（${wo.assigneeName}）`
            : '维修工单已自动创建，等待派单'
          : '心跳检测失败，正在自动生成维修工单…',
        time: new Date(Date.now() - Math.random() * 3600_000),
        handled: !!wo,
        relatedId: b.id,
        relatedName: b.name,
        workOrderId: wo?.id,
        workOrderStatus: wo?.status,
        assigneeName: wo?.assigneeName,
      });
    });

    workOrders.filter(w => w.type === 'rectify' && w.status !== 'completed' && w.status !== 'cancelled' && w.droneReport).forEach(wo => {
      const existing = list.find(a => a.workOrderId === wo.id);
      if (!existing) {
        list.push({
          id: `drone-${wo.id}`,
          type: 'drone',
          level: 'high',
          title: `${wo.billboardName} 无人机巡检异常`,
          description: `画面完整性 ${wo.droneReport.imageIntegrity}%，已自动生成整改工单${wo.assigneeName ? `并派单给 ${wo.assigneeName}` : ''}（${wo.status === 'assigned' ? '已派单' : wo.status === 'processing' ? '处理中' : '待派单'}）`,
          time: new Date(wo.createdTime),
          handled: wo.status === 'assigned' || wo.status === 'processing',
          relatedId: wo.billboardId,
          relatedName: wo.billboardName,
          workOrderId: wo.id,
          workOrderStatus: wo.status,
          assigneeName: wo.assigneeName,
          integrity: wo.droneReport.imageIntegrity,
        });
      }
    });

    contents.filter((c) => c.status === 'playing').slice(0, 2).forEach((c) =>
      list.push({
        id: `viol-${c.id}`,
        type: 'violation',
        level: 'high',
        title: `内容违规预警: ${c.title}`,
        description: 'AI检测到疑似违规内容，建议立即人工审核',
        time: new Date(Date.now() - Math.random() * 7200_000),
        handled: false,
        relatedId: c.id,
        relatedName: c.title,
      }),
    );

    const { needRenewal, expired } = checkExpirations();
    needRenewal.forEach((c) =>
      list.push({
        id: `expire-soon-${c.id}`,
        type: 'expire',
        level: 'medium',
        title: `合同即将到期: ${c.billboardName}`,
        description: `剩余 ${differenceInDays(new Date(c.endDate), new Date())} 天到期，到期后广告牌将自动停播`,
        time: new Date(),
        handled: false,
        relatedId: c.id,
        relatedName: c.billboardName,
      }),
    );
    expired.forEach((c) =>
      list.push({
        id: `expired-${c.id}`,
        type: 'expire',
        level: 'urgent',
        title: `合同已过期停播: ${c.billboardName}`,
        description: `合同已过期 ${Math.abs(differenceInDays(new Date(c.endDate), new Date()))} 天，广告牌已自动停播`,
        time: new Date(c.endDate),
        handled: false,
        relatedId: c.id,
        relatedName: c.billboardName,
      }),
    );

    contents.filter((c) => c.status === 'pending').forEach((c) =>
      list.push({
        id: `pend-${c.id}`,
        type: 'unreviewed',
        level: 'low',
        title: `待审核: ${c.title}`,
        description: `${c.advertiserName} 提交了新素材待初审`,
        time: new Date(c.submitTime),
        handled: false,
        relatedId: c.id,
        relatedName: c.title,
      }),
    );

    return list.sort((a, b) => b.time.getTime() - a.time.getTime());
  }, [billboards, contents, workOrders, checkExpirations]);

  const filtered = useMemo(() => {
    let list = alerts;
    if (filterLevel !== 'all') list = list.filter((a) => a.level === filterLevel);
    if (search) list = list.filter((a) => a.title.includes(search) || a.description.includes(search));
    return list;
  }, [alerts, filterLevel, search]);

  const stats = useMemo(() => ({
    total: alerts.length,
    urgent: alerts.filter((a) => a.level === 'urgent' && !a.handled).length,
    high: alerts.filter((a) => a.level === 'high' && !a.handled).length,
    violations: alerts.filter((a) => a.type === 'violation').length,
    faults: alerts.filter((a) => a.type === 'fault').length,
    drone: alerts.filter((a) => a.type === 'drone').length,
    unreviewed: alerts.filter((a) => a.type === 'unreviewed').length,
    handled: alerts.filter((a) => a.handled).length,
  }), [alerts]);

  const handleAlert = (id: string, action: 'handle' | 'remove', relatedId?: string, type?: string) => {
    if (action === 'remove' && relatedId && type === 'violation') {
      removeViolation(relatedId, '监管中心审核判定违规，强制下架');
    }
  };

  const trendOption = useMemo(() => ({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(13,33,55,0.95)', borderColor: 'rgba(0,212,255,0.3)', textStyle: { color: '#E2E8F0', fontSize: 11 } },
    legend: { data: ['违规', '故障', '巡检'], textStyle: { color: '#94A3B8', fontSize: 11 }, top: 0, right: 0 },
    grid: { left: 30, right: 10, top: 30, bottom: 20 },
    xAxis: {
      type: 'category',
      data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
      axisLine: { lineStyle: { color: 'rgba(0,212,255,0.2)' } },
      axisLabel: { color: '#64748B', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: 'rgba(0,212,255,0.08)' } },
      axisLabel: { color: '#64748B', fontSize: 10 },
    },
    series: [
      { name: '违规', type: 'line', smooth: true, data: [5, 7, 4, 6, 8, 12, 6], itemStyle: { color: '#FF3D57' }, lineStyle: { width: 2 }, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(255,61,87,0.35)' }, { offset: 1, color: 'rgba(255,61,87,0)' }] } } },
      { name: '故障', type: 'line', smooth: true, data: [3, 4, 6, 2, 5, 8, 4], itemStyle: { color: '#FFC107' }, lineStyle: { width: 2 }, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(255,193,7,0.35)' }, { offset: 1, color: 'rgba(255,193,7,0)' }] } } },
      { name: '巡检', type: 'line', smooth: true, data: [2, 3, 1, 4, 2, 3, 5], itemStyle: { color: '#00D4FF' }, lineStyle: { width: 2 }, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(0,212,255,0.35)' }, { offset: 1, color: 'rgba(0,212,255,0)' }] } } },
    ],
  }), []);

  const typeDistribution = useMemo(() => ({
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item', backgroundColor: 'rgba(13,33,55,0.95)', borderColor: 'rgba(0,212,255,0.3)', textStyle: { color: '#E2E8F0', fontSize: 11 } },
    legend: { orient: 'vertical', left: 10, top: 'center', textStyle: { color: '#94A3B8', fontSize: 11 }, icon: 'circle' },
    series: [{
      type: 'pie',
      radius: ['45%', '72%'],
      center: ['70%', '50%'],
      avoidLabelOverlap: true,
      itemStyle: { borderRadius: 6, borderColor: '#0D2137', borderWidth: 2 },
      label: { show: false },
      data: [
        { value: stats.violations, name: '内容违规', itemStyle: { color: '#FF3D57' } },
        { value: stats.faults, name: '设备故障', itemStyle: { color: '#FF8C00' } },
        { value: stats.drone, name: '巡检异常', itemStyle: { color: '#00D4FF' } },
        { value: stats.unreviewed, name: '待审素材', itemStyle: { color: '#43A047' } },
      ],
    }],
  }), [stats]);

  const levelStyles: any = {
    urgent: { color: 'text-alert-red', bg: 'bg-alert-red/10', border: 'border-alert-red/50', pulse: true, label: '紧急', icon: Zap },
    high: { color: 'text-warn-orange', bg: 'bg-warn-orange/10', border: 'border-warn-orange/40', label: '高', icon: AlertTriangle },
    medium: { color: 'text-heat-yellow', bg: 'bg-heat-yellow/10', border: 'border-heat-yellow/30', label: '中', icon: Bell },
    low: { color: 'text-tech-cyan', bg: 'bg-tech-cyan/10', border: 'border-tech-cyan/30', label: '低', icon: Activity },
  };

  return (
    <PageShell title="监管预警中心" subtitle="全网实时违规监测、故障告警与态势分析">
      <div className="h-full flex flex-col gap-4 p-6">
        <AnimatePresence>
          {stats.urgent > 0 && (
            <motion.div
              initial={{ y: -30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -30, opacity: 0 }}
              className="p-3 rounded-xl bg-alert-red/10 border-2 border-alert-red/40 flex items-center justify-between shadow-glow-red animate-pulse-slow"
            >
              <div className="flex items-center gap-3">
                <ShieldAlert className="w-6 h-6 text-alert-red flex-shrink-0" />
                <div>
                  <div className="text-alert-red font-bold">当前存在 {stats.urgent} 个紧急告警，请立即处理！</div>
                  <div className="text-[11px] text-alert-red/80">故障和巡检异常已自动生成工单并推荐最近维护人员</div>
                </div>
              </div>
              <div className="flex gap-2">
                <div className="px-3 py-1 rounded-full bg-alert-red/20 text-alert-red text-xs font-mono border border-alert-red/40">
                  {new Date().toLocaleTimeString()}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-7 gap-3">
          <StatCard label="预警总数" value={stats.total} color="text-tech-cyan" />
          <StatCard label="紧急告警" value={stats.urgent} color="text-alert-red" pulse={stats.urgent > 0} />
          <StatCard label="高级告警" value={stats.high} color="text-warn-orange" />
          <StatCard label="内容违规" value={stats.violations} color="text-alert-red" />
          <StatCard label="设备故障" value={stats.faults} color="text-warn-orange" />
          <StatCard label="巡检异常" value={stats.drone} color="text-tech-cyan" />
          <StatCard label="已处置" value={stats.handled} color="text-data-green" />
        </div>

        <div className="grid grid-cols-3 gap-4 flex-1 min-h-0">
          <div className="glass-card col-span-1 overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-white/5">
              <div className="flex items-center justify-between mb-2">
                <div className="section-title"><ShieldAlert className="w-4 h-4" /> 实时预警信息流</div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex gap-1 flex-1 flex-wrap">
                  {(['all', 'urgent', 'high', 'medium', 'low'] as const).map((lv) => (
                    <button
                      key={lv}
                      onClick={() => setFilterLevel(lv)}
                      className={`px-2 py-1 rounded text-[10px] transition-all ${
                        filterLevel === lv ? 'bg-tech-cyan/15 text-tech-cyan border border-tech-cyan/30' : 'text-gray-500 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      {lv === 'all' ? '全部' : levelStyles[lv].label}
                    </button>
                  ))}
                </div>
                <div className="w-28 relative flex-shrink-0">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-500" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} className="input-field pl-6 py-1 text-xs h-7" placeholder="搜索" />
                </div>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {filtered.map((a, i) => {
                const ls = levelStyles[a.level];
                const IIcon = a.type === 'drone' ? Camera : ls.icon;
                const hasWorkOrder = !!a.workOrderId;
                return (
                  <motion.div
                    key={a.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.02 }}
                    className={`p-3 rounded-xl border bg-space-3/30 ${ls.border} ${a.handled ? 'opacity-50' : ls.pulse ? 'animate-pulse-slow' : ''}`}
                  >
                    <div className="flex items-start gap-2 mb-2">
                      <span className={`p-1 rounded ${ls.bg} ${ls.color}`}><IIcon className="w-3.5 h-3.5" /></span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className={`text-sm font-medium ${a.handled ? 'text-gray-400 line-through' : 'text-white'}`}>{a.title}</h4>
                          <span className={`chip text-[10px] ${ls.bg} ${ls.color} border ${ls.border}`}>{ls.label}</span>
                          {a.handled && <span className="chip text-[10px] bg-data-green/10 text-data-green border border-data-green/30"><Check className="w-3 h-3 mr-0.5" />已处置</span>}
                          {hasWorkOrder && <span className="chip text-[10px] bg-tech-cyan/10 text-tech-cyan border border-tech-cyan/30"><Wrench className="w-3 h-3 mr-0.5" />已生成工单</span>}
                        </div>
                      </div>
                    </div>
                    <p className="text-[11px] text-gray-400 pl-6 mb-2">{a.description}</p>
                    {a.type === 'drone' && a.integrity !== undefined && (
                      <div className="pl-6 mb-2">
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="text-gray-500">画面完整性</span>
                          <div className="flex-1 h-1.5 rounded-full bg-space-3 overflow-hidden max-w-[120px]">
                            <div
                              className={`h-full rounded-full ${a.integrity >= 80 ? 'bg-data-green' : a.integrity >= 60 ? 'bg-heat-yellow' : 'bg-alert-red'}`}
                              style={{ width: `${a.integrity}%` }}
                            />
                          </div>
                          <span className={`font-mono ${a.integrity >= 80 ? 'text-data-green' : a.integrity >= 60 ? 'text-heat-yellow' : 'text-alert-red'}`}>{a.integrity}%</span>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center justify-between pl-6">
                      <span className="text-[10px] text-gray-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" />{format(new Date(a.time), 'MM-dd HH:mm', { locale: zhCN })}
                      </span>
                      {!a.handled && (
                        <div className="flex gap-1">
                          {a.type === 'violation' && (
                            <button onClick={() => handleAlert(a.id, 'remove', a.relatedId, a.type)} className="px-2 py-1 rounded text-[10px] bg-alert-red/10 text-alert-red border border-alert-red/30 hover:bg-alert-red/20 flex items-center gap-1">
                              <Ban className="w-3 h-3" /> 立即下架
                            </button>
                          )}
                          {(a.type === 'fault' || a.type === 'drone') && hasWorkOrder && a.assigneeName && (
                            <span className="chip text-[10px] bg-tech-cyan/10 text-tech-cyan border border-tech-cyan/30 flex items-center gap-1">
                              <Wrench className="w-3 h-3" /> {a.workOrderStatus === 'processing' ? '处理中' : '已派单'} · {a.assigneeName}
                            </span>
                          )}
                          <button onClick={() => handleAlert(a.id, 'handle')} className="px-2 py-1 rounded text-[10px] bg-data-green/10 text-data-green border border-data-green/30 hover:bg-data-green/20 flex items-center gap-1">
                            <Check className="w-3 h-3" /> 标记处置
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          <div className="col-span-2 grid grid-rows-2 gap-4 min-h-0">
            <div className="glass-card p-4 overflow-hidden flex flex-col">
              <div className="section-title mb-3"><Activity className="w-4 h-4" /> 7日告警趋势分析</div>
              <div className="flex-1 min-h-0">
                <ReactECharts option={trendOption} style={{ height: '100%', width: '100%' }} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 min-h-0">
              <div className="glass-card p-4 overflow-hidden flex flex-col">
                <div className="section-title mb-2"><FileText className="w-4 h-4" /> 告警类型分布</div>
                <div className="flex-1 min-h-0">
                  <ReactECharts option={typeDistribution} style={{ height: '100%', width: '100%' }} />
                </div>
              </div>
              <div className="glass-card p-4 overflow-hidden flex flex-col">
                <div className="section-title mb-3"><Shield className="w-4 h-4" /> 监管处置速报</div>
                <div className="space-y-3 text-xs">
                  {[
                    { k: '本月处置违规', v: '86', c: 'text-alert-red' },
                    { k: '下架违规内容', v: '32', c: 'text-warn-orange' },
                    { k: '自动生成工单', v: String(stats.faults + stats.drone), c: 'text-tech-cyan' },
                    { k: '审批通过素材', v: '1,240', c: 'text-tech-cyan' },
                    { k: '平均响应时长', v: '8.6min', c: 'text-data-green' },
                    { k: '处置完成率', v: '98.5%', c: 'text-data-green' },
                  ].map((s, i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-space-3/40 border border-white/5">
                      <span className="text-gray-400">{s.k}</span>
                      <span className={`text-base font-bold font-mono ${s.c}`}>{s.v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}

function StatCard({ label, value, color, pulse }: { label: string; value: number; color: string; pulse?: boolean }) {
  return (
    <div className={`glass-card p-3 ${pulse ? 'animate-pulse-slow' : ''}`}>
      <div className="text-[11px] text-gray-400 mb-1">{label}</div>
      <div className={`text-2xl font-bold font-mono ${color}`}>{value}</div>
    </div>
  );
}
