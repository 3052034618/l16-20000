import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  FileSignature, Calendar, User, MapPin, DollarSign, Clock, AlertTriangle,
  Search, Filter, Check, RefreshCw, ChevronRight, Eye, AlertCircle,
} from 'lucide-react';
import { useContractStore } from '@/stores/useContractStore';
import { useAuthStore } from '@/stores/useAuthStore';
import type { Contract, ContractStatus } from '@/types';
import { format, differenceInDays, differenceInCalendarDays } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import PageShell from '@/components/PageShell';

const statusConfig: Record<ContractStatus, { label: string; color: string; bg: string; border: string }> = {
  active: { label: '履行中', color: 'text-data-green', bg: 'bg-data-green/10', border: 'border-data-green/30' },
  renew_pending: { label: '待续签', color: 'text-warn-orange', bg: 'bg-warn-orange/10', border: 'border-warn-orange/30' },
  expired: { label: '已过期', color: 'text-gray-500', bg: 'bg-gray-500/10', border: 'border-gray-500/30' },
  terminated: { label: '已终止', color: 'text-alert-red', bg: 'bg-alert-red/10', border: 'border-alert-red/30' },
};

export default function ContractCenter() {
  const { contracts, filterStatus, setFilterStatus, renewContract, checkExpirations } = useContractStore();
  const { currentUser } = useAuthStore();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Contract | null>(null);

  const { needRenewal, expired } = useMemo(() => checkExpirations(), [checkExpirations]);

  const myContracts = useMemo(() => {
    let list = contracts;
    if (currentUser?.role === 'advertiser') {
      list = list.filter((c) => c.advertiserId.startsWith('adv-'));
    }
    if (filterStatus !== 'all') list = list.filter((c) => c.status === filterStatus);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) => c.billboardName.toLowerCase().includes(q) || c.advertiserName.toLowerCase().includes(q) || c.id.toLowerCase().includes(q),
      );
    }
    return list.sort((a, b) => {
      const da = differenceInCalendarDays(new Date(a.endDate), new Date());
      const db = differenceInCalendarDays(new Date(b.endDate), new Date());
      return da - db;
    });
  }, [contracts, filterStatus, search, currentUser]);

  const stats = useMemo(() => ({
    total: contracts.length,
    active: contracts.filter((c) => c.status === 'active').length,
    renewPending: needRenewal.length,
    expired: expired.length,
    totalAmount: contracts.reduce((a, c) => a + (c.status !== 'terminated' ? c.amount : 0), 0),
  }), [contracts, needRenewal, expired]);

  return (
    <PageShell title="合同管理" subtitle="广告位合同全生命周期管理，到期自动预警">
      <div className="h-full flex flex-col gap-4 p-6">
        <div className="grid grid-cols-5 gap-3">
          <StatCard label="合同总数" value={stats.total} color="text-tech-cyan" />
          <StatCard label="履行中" value={stats.active} color="text-data-green" />
          <StatCard label="待续签" value={stats.renewPending} color="text-warn-orange" pulse={stats.renewPending > 0} />
          <StatCard label="已过期" value={stats.expired} color="text-gray-400" />
          <StatCard label="合同总金额(万)" value={(stats.totalAmount / 10000).toFixed(1)} color="text-data-green" />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-2 overflow-x-auto">
            <FilterBtn active={filterStatus === 'all'} onClick={() => setFilterStatus('all')} label="全部" count={stats.total} />
            <FilterBtn active={filterStatus === 'active'} onClick={() => setFilterStatus('active')} label="履行中" count={stats.active} accent="green" />
            <FilterBtn active={filterStatus === 'renew_pending'} onClick={() => setFilterStatus('renew_pending')} label="待续签" count={stats.renewPending} accent="orange" />
            <FilterBtn active={filterStatus === 'expired'} onClick={() => setFilterStatus('expired')} label="已过期" count={stats.expired} accent="gray" />
          </div>
          <div className="w-64 relative flex-shrink-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索广告牌/广告商/合同号" className="input-field pl-9 py-2 text-sm" />
          </div>
        </div>

        <div className="flex-1 grid grid-cols-5 gap-4 min-h-0">
          <div className="col-span-3 glass-card overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b border-white/5 section-title">
              <FileSignature className="w-4 h-4" /> 合同列表 · {myContracts.length}
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {myContracts.map((c, i) => {
                const days = differenceInDays(new Date(c.endDate), new Date());
                const soon = days >= 0 && days <= 30;
                const cfg = statusConfig[c.status];
                const isExpired = days < 0;
                return (
                  <motion.div
                    key={c.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.01 }}
                    onClick={() => setSelected(c)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all
                      ${selected?.id === c.id ? 'bg-tech-cyan/10 border-tech-cyan/40 shadow-glow-cyan' :
                        soon && !isExpired ? 'bg-warn-orange/5 border-warn-orange/25 animate-blink-orange' :
                        'bg-space-3/30 border-white/5 hover:border-tech-cyan/25'}`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`p-1.5 rounded-lg ${cfg.bg} ${cfg.color} border ${cfg.border}`}>
                          <FileSignature className="w-4 h-4" />
                        </span>
                        <div>
                          <div className="text-xs font-mono text-tech-cyan/80">{c.id.toUpperCase()}</div>
                          <div className="text-sm font-medium text-white">{c.billboardName}</div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className={`chip ${cfg.bg} ${cfg.color} border ${cfg.border}`}>{cfg.label}</span>
                        <div className={`text-sm font-bold font-mono ${soon && !isExpired ? 'text-warn-orange' : isExpired ? 'text-gray-500' : 'text-white'}`}>
                          ¥{c.amount.toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-4 text-[11px] text-gray-400">
                      <span className="flex items-center gap-1"><User className="w-3 h-3" />{c.advertiserName}</span>
                      <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />
                        {format(new Date(c.startDate), 'MM-dd', { locale: zhCN })} → {format(new Date(c.endDate), 'MM-dd', { locale: zhCN })}
                      </span>
                      <span className={`flex items-center gap-1 ${soon && !isExpired ? 'text-warn-orange' : isExpired ? 'text-alert-red' : ''}`}>
                        {soon && !isExpired && <AlertTriangle className="w-3 h-3" />}
                        {isExpired ? `已过期${Math.abs(days)}天` :
                          soon ? `剩余${days}天·待续签` :
                          `剩余${days}天`}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          <div className="col-span-2 glass-card overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b border-white/5 flex items-center justify-between">
              <div className="section-title"><Eye className="w-4 h-4" /> 合同详情</div>
            </div>
            {selected ? (
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {(() => {
                  const cfg = statusConfig[selected.status];
                  const days = differenceInDays(new Date(selected.endDate), new Date());
                  const totalDays = Math.max(1, differenceInDays(new Date(selected.endDate), new Date(selected.startDate)));
                  const passed = totalDays - Math.max(0, days);
                  const progress = Math.min(100, (passed / totalDays) * 100);
                  const isExpired = days < 0;
                  const soon = days >= 0 && days <= 30;
                  return (
                    <>
                      <div className={`p-4 rounded-xl border-2 ${cfg.bg} ${cfg.border}`}>
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <div className="text-xs text-gray-400">合同编号</div>
                            <div className="text-lg font-mono font-bold text-white">{selected.id.toUpperCase()}</div>
                          </div>
                          <span className={`chip ${cfg.bg} ${cfg.color} border ${cfg.border}`}>{cfg.label}</span>
                        </div>
                        <div className="mt-3">
                          <div className="flex justify-between text-[11px] text-gray-400 mb-1">
                            <span>履行进度</span>
                            <span>{progress.toFixed(0)}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-space-3 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${progress}%` }}
                              className={`h-full rounded-full ${isExpired ? 'bg-gray-500' : soon ? 'bg-warn-orange' : 'bg-gradient-to-r from-tech-cyan to-data-green'}`}
                            />
                          </div>
                          <div className="mt-1 text-[10px] text-gray-500 flex justify-between">
                            <span>{format(new Date(selected.startDate), 'yyyy-MM-dd', { locale: zhCN })}</span>
                            <span>{format(new Date(selected.endDate), 'yyyy-MM-dd', { locale: zhCN })}</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <InfoCell icon={<MapPin className="w-3 h-3" />} label="关联广告牌" value={selected.billboardName} />
                        <InfoCell icon={<User className="w-3 h-3" />} label="广告商" value={selected.advertiserName} />
                        <InfoCell icon={<DollarSign className="w-3 h-3" />} label="合同金额" value={<span className="text-data-green font-bold">¥{selected.amount.toLocaleString()}</span>} />
                        <InfoCell icon={<Clock className="w-3 h-3" />} label="剩余天数" value={
                          <span className={isExpired ? 'text-alert-red' : soon ? 'text-warn-orange' : 'text-white'}>
                            {isExpired ? `已过期${Math.abs(days)}天` : `${days}天`}
                          </span>
                        } />
                      </div>

                      {soon && !isExpired && (
                        <div className="p-3 rounded-xl bg-warn-orange/10 border border-warn-orange/30 flex items-start gap-2">
                          <AlertCircle className="w-5 h-5 text-warn-orange flex-shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <div className="text-sm font-medium text-warn-orange mb-0.5">即将到期提醒</div>
                            <div className="text-xs text-gray-300 mb-3">该合同将在 {days} 天后到期，建议尽快办理续签手续。{selected.autoStopOnExpire && '到期后将自动停播相关广告。'}</div>
                            {currentUser?.role !== 'regulator' && (
                              <div className="flex gap-2">
                                <button onClick={() => renewContract(selected.id, 365)} className="btn-warn text-xs py-1.5 flex-1 flex items-center justify-center gap-1">
                                  <RefreshCw className="w-3.5 h-3.5" /> 续签1年
                                </button>
                                <button onClick={() => renewContract(selected.id, 90)} className="btn-primary text-xs py-1.5 px-3 flex items-center justify-center gap-1">
                                  续签3月
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {isExpired && (
                        <div className="p-3 rounded-xl bg-alert-red/10 border border-alert-red/30 flex items-start gap-2">
                          <AlertCircle className="w-5 h-5 text-alert-red flex-shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <div className="text-sm font-medium text-alert-red mb-0.5">合同已过期 · 关联广告牌已自动停播</div>
                            <div className="text-xs text-gray-300 mb-3">该广告牌当前显示"合同过期·停播"状态，续签后将自动恢复播放。</div>
                            {currentUser?.role !== 'regulator' && (
                              <div className="flex gap-2">
                                <button onClick={() => renewContract(selected.id, 365)} className="btn-primary text-xs py-1.5 flex-1 flex items-center justify-center gap-1">
                                  <RefreshCw className="w-3.5 h-3.5" /> 续签1年恢复播放
                                </button>
                                <button onClick={() => renewContract(selected.id, 90)} className="btn-warn text-xs py-1.5 px-3 flex items-center justify-center gap-1">
                                  续签3月
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="pt-2 border-t border-white/5 space-y-1 text-xs">
                        <div className="flex justify-between text-gray-400">
                          <span>运营方</span>
                          <span className="text-white">城市之光运营</span>
                        </div>
                        <div className="flex justify-between text-gray-400">
                          <span>自动停播</span>
                          <span className={selected.autoStopOnExpire ? 'text-data-green' : 'text-gray-400'}>
                            {selected.autoStopOnExpire ? '已开启' : '未开启'}
                          </span>
                        </div>
                        <div className="flex justify-between text-gray-400">
                          <span>续签提醒</span>
                          <span className={selected.reminderSent ? 'text-warn-orange' : 'text-gray-400'}>
                            {selected.reminderSent ? '已发送' : '待触发'}
                          </span>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-500 text-sm gap-3">
                <div className="w-16 h-16 rounded-full bg-tech-cyan/5 flex items-center justify-center border border-tech-cyan/10">
                  <ChevronRight className="w-8 h-8 text-tech-cyan/40" />
                </div>
                <p>从左侧选择合同查看详情</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  );
}

function StatCard({ label, value, color, pulse }: { label: string; value: string | number; color: string; pulse?: boolean }) {
  return (
    <div className={`glass-card p-3 ${pulse ? 'animate-pulse-slow' : ''}`}>
      <div className="text-[11px] text-gray-400 mb-1">{label}</div>
      <div className={`text-2xl font-bold font-mono ${color}`}>{value}</div>
    </div>
  );
}

function FilterBtn({ active, onClick, label, count, accent }: any) {
  const accentMap: any = {
    green: 'text-data-green border-data-green/40 bg-data-green/10',
    orange: 'text-warn-orange border-warn-orange/40 bg-warn-orange/10',
    gray: 'text-gray-400 border-gray-500/40 bg-gray-500/10',
  };
  return (
    <button onClick={onClick} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 border flex-shrink-0
      ${active ? accent ? accentMap[accent] : 'bg-tech-cyan/15 text-tech-cyan border-tech-cyan/40' : 'text-gray-400 hover:text-white hover:bg-white/5 border-transparent'}`}>
      {label}<span className="font-mono opacity-70">{count}</span>
    </button>
  );
}

function InfoCell({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="p-2.5 rounded-lg bg-space-3/40 border border-white/5">
      <div className="text-[10px] text-gray-500 mb-1 flex items-center gap-1">{icon}{label}</div>
      <div className="text-xs text-white">{value}</div>
    </div>
  );
}
