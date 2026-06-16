import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Wrench, Camera as DroneCam, Clock, MapPin, User, Calendar, AlertTriangle,
  Search, Filter, Check, ChevronRight, ArrowLeftCircle, CheckCircle2, Send,
  Zap, Eye, FileImage, MessageSquare,
} from 'lucide-react';
import { useWorkOrderStore } from '@/stores/useWorkOrderStore';
import { useAuthStore } from '@/stores/useAuthStore';
import type { WorkOrder, Priority, WorkOrderStatus, WorkOrderType } from '@/types';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import PageShell from '@/components/PageShell';

const typeConfig: Record<WorkOrderType, { label: string; icon: any; color: string }> = {
  repair: { label: '故障维修', icon: Wrench, color: 'text-alert-red' },
  rectify: { label: '巡检整改', icon: DroneCam, color: 'text-warn-orange' },
};
const priorityConfig: Record<Priority, { label: string; color: string; bg: string }> = {
  low: { label: '低', color: 'text-gray-400', bg: 'bg-gray-400/10 border-gray-500/30' },
  medium: { label: '中', color: 'text-tech-cyan', bg: 'bg-tech-cyan/10 border-tech-cyan/30' },
  high: { label: '高', color: 'text-heat-yellow', bg: 'bg-heat-yellow/10 border-heat-yellow/30' },
  urgent: { label: '紧急', color: 'text-alert-red', bg: 'bg-alert-red/10 border-alert-red/30 animate-pulse-slow' },
};
const statusConfig: Record<WorkOrderStatus, { label: string; color: string; bg: string; icon: any }> = {
  created: { label: '待派单', color: 'text-gray-400', bg: 'bg-gray-500/10', icon: Clock },
  assigned: { label: '已派单', color: 'text-tech-cyan', bg: 'bg-tech-cyan/10', icon: Send },
  processing: { label: '处理中', color: 'text-heat-yellow', bg: 'bg-heat-yellow/10', icon: Zap },
  completed: { label: '已完成', color: 'text-data-green', bg: 'bg-data-green/10', icon: CheckCircle2 },
  cancelled: { label: '已取消', color: 'text-gray-500', bg: 'bg-gray-500/10', icon: Eye },
};

const mockStaff = [
  { id: 'tech-1', name: '赵维修', distance: 0.3 },
  { id: 'tech-2', name: '钱工程', distance: 0.8 },
  { id: 'tech-3', name: '孙师傅', distance: 1.2 },
  { id: 'tech-4', name: '李维护', distance: 2.5 },
];

export default function WorkOrderCenter() {
  const { workOrders, filterType, setFilterType, filterStatus, setFilterStatus,
          assignOrder, startProcessing, completeOrder } = useWorkOrderStore();
  const { currentUser } = useAuthStore();
  const [selected, setSelected] = useState<WorkOrder | null>(null);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    let list = [...workOrders];
    if (filterType !== 'all') list = list.filter((w) => w.type === filterType);
    if (filterStatus !== 'all') list = list.filter((w) => w.status === filterStatus);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((w) => w.title.toLowerCase().includes(q) || w.billboardName.toLowerCase().includes(q));
    }
    return list.sort((a, b) => {
      const pmap = { urgent: 0, high: 1, medium: 2, low: 3 } as const;
      return pmap[a.priority] - pmap[b.priority];
    });
  }, [workOrders, filterType, filterStatus, search]);

  const stats = useMemo(() => ({
    total: workOrders.length,
    created: workOrders.filter((w) => w.status === 'created').length,
    assigned: workOrders.filter((w) => w.status === 'assigned').length,
    processing: workOrders.filter((w) => w.status === 'processing').length,
    completed: workOrders.filter((w) => w.status === 'completed').length,
    repair: workOrders.filter((w) => w.type === 'repair').length,
    rectify: workOrders.filter((w) => w.type === 'rectify').length,
  }), [workOrders]);

  return (
    <PageShell title="工单中心" subtitle="故障维修与无人机巡检整改工单管理">
      <div className="h-full flex flex-col gap-4 p-6">
        <div className="grid grid-cols-7 gap-3">
          <StatCard label="工单总数" value={stats.total} color="text-tech-cyan" />
          <StatCard label="待派单" value={stats.created} color="text-gray-400" />
          <StatCard label="已派单" value={stats.assigned} color="text-tech-cyan" pulse={stats.assigned > 0} />
          <StatCard label="处理中" value={stats.processing} color="text-heat-yellow" pulse />
          <StatCard label="已完成" value={stats.completed} color="text-data-green" />
          <StatCard label="维修工单" value={stats.repair} color="text-alert-red" />
          <StatCard label="整改工单" value={stats.rectify} color="text-warn-orange" />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-2 overflow-x-auto">
            <FilterBtn active={filterStatus === 'all'} onClick={() => setFilterStatus('all')} label="全部" count={stats.total} />
            <FilterBtn active={filterStatus === 'created'} onClick={() => setFilterStatus('created')} label="待派单" count={stats.created} accent="gray" />
            <FilterBtn active={filterStatus === 'processing'} onClick={() => setFilterStatus('processing')} label="处理中" count={stats.processing} accent="yellow" />
            <div className="w-px bg-white/10 mx-1" />
            <FilterBtn active={filterType === 'all'} onClick={() => setFilterType('all')} label="全类型" count={stats.total} />
            <FilterBtn active={filterType === 'repair'} onClick={() => setFilterType('repair')} label="故障维修" count={stats.repair} accent="red" />
            <FilterBtn active={filterType === 'rectify'} onClick={() => setFilterType('rectify')} label="巡检整改" count={stats.rectify} accent="orange" />
          </div>
          <div className="w-64 relative flex-shrink-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索工单/广告牌" className="input-field pl-9 py-2 text-sm" />
          </div>
        </div>

        <div className="flex-1 grid grid-cols-5 gap-4 min-h-0">
          <div className="col-span-3 glass-card overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b border-white/5 section-title">
              <Wrench className="w-4 h-4" /> 工单列表 · {filtered.length}
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {filtered.length === 0 && <div className="text-center text-gray-500 py-16 text-sm">暂无工单</div>}
              {filtered.map((w, i) => {
                const tcfg = typeConfig[w.type];
                const pcfg = priorityConfig[w.priority];
                const scfg = statusConfig[w.status];
                const I1 = tcfg.icon;
                const I2 = scfg.icon;
                return (
                  <motion.div
                    key={w.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.02 }}
                    onClick={() => setSelected(w)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all
                      ${selected?.id === w.id
                        ? 'bg-tech-cyan/10 border-tech-cyan/40 shadow-glow-cyan'
                        : 'bg-space-3/30 border-white/5 hover:border-tech-cyan/25'}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className={`p-2 rounded-lg bg-space-2 border ${pcfg.bg}`}>
                          <I1 className={`w-4 h-4 ${tcfg.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <h4 className="text-white font-medium truncate">{w.title}</h4>
                            <span className={`chip text-[10px] ${pcfg.bg} ${pcfg.color} border`}>{pcfg.label}优先级</span>
                          </div>
                          <div className="text-[11px] text-gray-400 flex flex-wrap gap-x-3 gap-y-0.5">
                            <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{w.billboardName}</span>
                            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />
                              {format(new Date(w.createdTime), 'MM-dd HH:mm', { locale: zhCN })}
                            </span>
                            {w.assigneeName && <span className="flex items-center gap-1"><User className="w-3 h-3" />{w.assigneeName}</span>}
                          </div>
                        </div>
                      </div>
                      <span className={`chip flex items-center gap-1 ${scfg.bg} ${scfg.color}`}>
                        <I2 className="w-3 h-3" />{scfg.label}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          <div className="col-span-2 glass-card overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b border-white/5 flex items-center justify-between">
              <div className="section-title"><Eye className="w-4 h-4" /> 工单详情</div>
              {selected && <button onClick={() => setSelected(null)} className="text-xs text-gray-500 hover:text-white"><ArrowLeftCircle className="w-3.5 h-3.5 inline mr-1" />返回</button>}
            </div>
            {selected ? (
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {(() => {
                  const pcfg = priorityConfig[selected.priority];
                  const scfg = statusConfig[selected.status];
                  const tcfg = typeConfig[selected.type];
                  const IT = tcfg.icon; const IS = scfg.icon;
                  return (
                    <>
                      <div className="p-3 rounded-xl border bg-space-3/30 border-white/5">
                        <div className="flex items-center gap-2 mb-1">
                          <div className={`p-1.5 rounded-lg ${pcfg.bg} border`}>
                            <IT className={`w-4 h-4 ${tcfg.color}`} />
                          </div>
                          <h3 className="text-lg font-bold text-white flex-1">{selected.title}</h3>
                          <span className={`chip ${pcfg.bg} ${pcfg.color} border`}>{pcfg.label}优先</span>
                          <span className={`chip ${scfg.bg} ${scfg.color} flex items-center gap-1`}>
                            <IS className="w-3 h-3" />{scfg.label}
                          </span>
                        </div>
                        <p className="text-sm text-gray-300 mt-2">{selected.description}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <InfoCell label="关联广告牌" value={selected.billboardName} />
                        <InfoCell label="工单类型" value={tcfg.label} />
                        <InfoCell label="创建时间" value={format(new Date(selected.createdTime), 'MM-dd HH:mm', { locale: zhCN })} />
                        <InfoCell label="指派人员" value={selected.assigneeName || '未派单'} />
                        {selected.assignedTime && <InfoCell label="派单时间" value={format(new Date(selected.assignedTime), 'MM-dd HH:mm', { locale: zhCN })} />}
                        {selected.completedTime && <InfoCell label="完成时间" value={format(new Date(selected.completedTime), 'MM-dd HH:mm', { locale: zhCN })} />}
                      </div>

                      {selected.droneReport && (
                        <div className="p-3 rounded-xl border bg-space-3/30 border-warn-orange/20">
                          <div className="section-title mb-3"><DroneCam className="w-4 h-4 text-warn-orange" /> 无人机巡检报告</div>
                          <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
                            <InfoCell label="飞行时间" value={format(new Date(selected.droneReport.flightTime), 'MM-dd HH:mm', { locale: zhCN })} />
                            <InfoCell label="画面完整性" value={
                              <span className={selected.droneReport.imageIntegrity >= 90 ? 'text-data-green' : 'text-alert-red'}>
                                {selected.droneReport.imageIntegrity}%
                              </span>
                            } />
                          </div>
                          <div className="mb-2">
                            <div className="text-[11px] text-gray-400 mb-1.5">检测问题</div>
                            <ul className="text-xs text-gray-300 space-y-1">
                              {selected.droneReport.issues.map((iss, i) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <AlertTriangle className="w-3 h-3 text-warn-orange mt-0.5 flex-shrink-0" />
                                  {iss}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="text-[11px] text-gray-400 mb-1.5 flex items-center gap-1">
                            <FileImage className="w-3 h-3" /> 现场照片
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {selected.droneReport.photos.map((p, i) => (
                              <div
                                key={i}
                                className="aspect-video rounded-lg border border-white/10"
                                style={{ background: `linear-gradient(135deg,#0D2137,#1E3A5F),url(${p}) center/cover`, backgroundBlendMode: 'overlay' }}
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      {selected.status === 'created' && currentUser?.role === 'operator' && (
                        <div className="space-y-2">
                          <div className="text-xs text-gray-400 flex items-center gap-1">
                            <User className="w-3 h-3" /> 智能派单推荐（按距离排序）
                          </div>
                          <div className="space-y-1.5">
                            {mockStaff.map((s) => (
                              <button
                                key={s.id}
                                onClick={() => assignOrder(selected.id, s.id, s.name)}
                                className="w-full p-2.5 rounded-lg border border-white/10 bg-space-3/40 hover:border-tech-cyan/40 hover:bg-tech-cyan/10 transition-all flex items-center justify-between text-sm group"
                              >
                                <span className="text-white flex items-center gap-2">
                                  <span className="w-7 h-7 rounded-full bg-tech-cyan/20 flex items-center justify-center text-tech-cyan text-xs font-bold">{s.name[0]}</span>
                                  {s.name}
                                </span>
                                <span className="text-[11px] text-gray-400 group-hover:text-tech-cyan">
                                  {s.distance < 1 ? `${s.distance * 1000}m` : `${s.distance}km`}
                                  <ChevronRight className="w-3 h-3 inline ml-1" />
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {selected.status === 'assigned' && currentUser?.role === 'operator' && (
                        <button onClick={() => startProcessing(selected.id)} className="btn-warn w-full flex items-center justify-center gap-2">
                          <Zap className="w-4 h-4" /> 确认开始处理
                        </button>
                      )}

                      {(selected.status === 'processing' || selected.status === 'assigned') && (
                        <button onClick={() => completeOrder(selected.id)} className="btn-primary w-full flex items-center justify-center gap-2">
                          <Check className="w-4 h-4" /> 标记工单完成
                        </button>
                      )}
                    </>
                  );
                })()}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-500 text-sm gap-3">
                <div className="w-16 h-16 rounded-full bg-tech-cyan/5 flex items-center justify-center border border-tech-cyan/10">
                  <Wrench className="w-8 h-8 text-tech-cyan/40" />
                </div>
                <p>从左侧选择工单查看详情并处理</p>
              </div>
            )}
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

function FilterBtn({ active, onClick, label, count, accent }: any) {
  const accentMap: any = {
    yellow: 'text-heat-yellow border-heat-yellow/40 bg-heat-yellow/10',
    red: 'text-alert-red border-alert-red/40 bg-alert-red/10',
    orange: 'text-warn-orange border-warn-orange/40 bg-warn-orange/10',
    gray: 'text-gray-300 border-gray-500/40 bg-gray-500/10',
  };
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 border flex-shrink-0
        ${active ? accent ? accentMap[accent] : 'bg-tech-cyan/15 text-tech-cyan border-tech-cyan/40' : 'text-gray-400 hover:text-white hover:bg-white/5 border-transparent'}`}
    >
      {label}<span className="font-mono opacity-70">{count}</span>
    </button>
  );
}

function InfoCell({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="p-2 rounded-lg bg-space-3/40 border border-white/5">
      <div className="text-[10px] text-gray-500 mb-0.5">{label}</div>
      <div className="text-xs text-white">{value}</div>
    </div>
  );
}
