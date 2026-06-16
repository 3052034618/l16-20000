import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Map, Layers, Eye, EyeOff, Navigation, Zap,
  FileCheck, ClipboardList, FileSignature, AlertOctagon,
  BarChart2, Users, LogOut, ChevronRight, Bell, Search,
  Filter, Radio, Activity, ThermometerSun, PlayCircle, Camera, Upload,
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import Scene3D from '@/components/three/Scene3D';
import { PriceLegend } from '@/components/three/HeatmapLayer';
import BillboardDetail from '@/components/BillboardDetail';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSceneStore } from '@/stores/useSceneStore';
import { useWorkOrderStore } from '@/stores/useWorkOrderStore';
import { useContentStore } from '@/stores/useContentStore';
import { useContractStore } from '@/stores/useContractStore';
import type { SceneView, UserRole } from '@/types';

const navItems: { key: string; label: string; path: string; icon: typeof Map; roles: UserRole[] }[] = [
  { key: 'dashboard', label: '3D可视化', path: '/', icon: Map, roles: ['advertiser', 'operator', 'regulator'] },
  { key: 'upload', label: '素材提交', path: '/approval?tab=upload', icon: Upload, roles: ['advertiser'] },
  { key: 'approval', label: '审批中心', path: '/approval', icon: FileCheck, roles: ['operator', 'regulator'] },
  { key: 'workorders', label: '工单中心', path: '/workorders', icon: ClipboardList, roles: ['operator'] },
  { key: 'contracts', label: '合同管理', path: '/contracts', icon: FileSignature, roles: ['advertiser', 'operator', 'regulator'] },
  { key: 'monitor', label: '监管预警', path: '/monitor', icon: AlertOctagon, roles: ['regulator'] },
  { key: 'reports', label: '数据报表', path: '/reports', icon: BarChart2, roles: ['advertiser', 'operator', 'regulator'] },
];

const viewOptions: { key: SceneView; label: string }[] = [
  { key: 'overview', label: '全景' },
  { key: 'commercial', label: '商业区' },
  { key: 'mainroad', label: '主干道' },
  { key: 'community', label: '社区' },
  { key: 'center', label: '监管中心' },
];

export default function Dashboard3D() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, logout } = useAuthStore();
  const { billboards, selectedBillboardId, setSelectedBillboard, currentView, setCurrentView,
          heatmapVisible, toggleHeatmap, priceColorVisible, togglePriceColor,
          labelsVisible, toggleLabels, cruiseMode, toggleCruise, cruiseSpeed, setCruiseSpeed } = useSceneStore();
  const { workOrders } = useWorkOrderStore();
  const { contents } = useContentStore();
  const { contracts, checkExpirations, isContractExpired } = useContractStore();

  const [search, setSearch] = useState('');
  const [alertsVisible, setAlertsVisible] = useState(true);

  const selectedBillboard = useMemo(
    () => billboards.find((b) => b.id === selectedBillboardId) || null,
    [billboards, selectedBillboardId],
  );

  const filteredBillboards = useMemo(() => {
    if (!search) return billboards;
    const q = search.toLowerCase();
    return billboards.filter(
      (b) => b.code.toLowerCase().includes(q) || b.name.toLowerCase().includes(q) || b.operatorName.toLowerCase().includes(q),
    );
  }, [billboards, search]);

  const stats = useMemo(() => {
    const activeBBs = billboards.filter(b => !isContractExpired(b.id));
    const online = activeBBs.filter((b) => b.status === 'online').length;
    const fault = billboards.filter((b) => b.status === 'fault').length;
    const expiredStopped = billboards.filter(b => isContractExpired(b.id)).length;
    const pendingReview = contents.filter((c) => c.status === 'pending' || c.status === 'approved_first').length;
    const pendingOrders = workOrders.filter((w) => w.status !== 'completed').length;
    const totalPed = activeBBs.reduce((a, b) => a + b.realtimePedestrians, 0);
    const daily = activeBBs.reduce((a, b) => a + b.dailyPlayCount, 0);
    const { needRenewal, expired } = checkExpirations();
    return { online, fault, total: billboards.length, expiredStopped, pendingReview, pendingOrders, totalPed, daily,
             needRenewal: needRenewal.length, expired: expired.length };
  }, [billboards, contents, workOrders, checkExpirations, isContractExpired]);

  const alertItems = useMemo(() => {
    const items: { type: 'error' | 'warn' | 'info'; msg: string }[] = [];
    if (stats.fault > 0) items.push({ type: 'error', msg: `检测到 ${stats.fault} 个广告牌故障，已自动生成维修工单` });
    if (stats.needRenewal > 0) items.push({ type: 'warn', msg: `${stats.needRenewal} 份合同将在30天内到期，请及时续签` });
    if (stats.expired > 0) items.push({ type: 'error', msg: `${stats.expired} 份合同已过期，相关广告位已自动停播` });
    if (stats.pendingReview > 0) items.push({ type: 'info', msg: `${stats.pendingReview} 份广告素材待审批` });
    if (stats.pendingOrders > 0) items.push({ type: 'warn', msg: `${stats.pendingOrders} 个工单待处理` });
    return items;
  }, [stats]);

  const [alertIdx, setAlertIdx] = useState(0);
  useEffect(() => {
    if (alertItems.length <= 1) return;
    const id = setInterval(() => setAlertIdx((i) => (i + 1) % alertItems.length), 4000);
    return () => clearInterval(id);
  }, [alertItems.length]);

  if (!currentUser) return null;

  const availableNav = navItems.filter((n) => n.roles.includes(currentUser.role));

  const handleNav = (key: string, path: string) => {
    if (key === 'dashboard') { /* stay */ }
    else navigate(path);
  };

  return (
    <div className="relative w-full h-full bg-deep-space overflow-hidden flex">
      
      {/* 左侧侧边栏 */}
      <aside className="w-20 h-full bg-space-2/80 backdrop-blur-xl border-r border-tech-cyan/15 flex flex-col items-center py-5 z-20">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-tech-cyan/30 to-tech-cyan/5 border border-tech-cyan/40 flex items-center justify-center shadow-glow-cyan mb-6">
          <Activity className="w-6 h-6 text-tech-cyan" />
        </div>

        <div className="flex-1 flex flex-col gap-2 w-full px-2">
          {availableNav.map((nav) => {
            const Icon = nav.icon;
            const active = nav.key === 'dashboard'
              ? location.pathname === '/'
              : nav.key === 'upload'
                ? location.pathname === '/approval' && location.search.includes('tab=upload')
                : location.pathname.startsWith('/' + nav.key);
            return (
              <button
                key={nav.key}
                onClick={() => handleNav(nav.key, nav.path)}
                className={`group relative w-full py-3 rounded-xl flex flex-col items-center gap-1 transition-all
                  ${active
                    ? 'bg-tech-cyan/15 border border-tech-cyan/40 shadow-glow-cyan text-tech-cyan'
                    : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'}`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px]">{nav.label}</span>
                {active && (
                  <span className="absolute -left-[9px] top-1/2 -translate-y-1/2 w-1 h-8 bg-tech-cyan rounded-r-full shadow-glow-cyan" />
                )}
              </button>
            );
          })}
        </div>

        <div className="w-full flex flex-col items-center gap-3">
          <div className="relative">
            <img
              src={currentUser.avatar}
              alt=""
              className="w-10 h-10 rounded-full border-2 border-tech-cyan/40 bg-space-3"
            />
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-data-green border-2 border-space-2" />
          </div>
          <div className="text-[10px] text-gray-400 text-center leading-tight">
            <div className="text-white/90 font-medium">{currentUser.name}</div>
            <div>{{ advertiser: '广告商', operator: '运营公司', regulator: '城管部门' }[currentUser.role]}</div>
          </div>
          <button
            onClick={logout}
            className="p-2 rounded-lg text-gray-500 hover:text-alert-red hover:bg-alert-red/10 transition-all"
            title="退出登录"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* 主区域 */}
      <div className="flex-1 h-full flex flex-col relative">
        
        {/* 顶部栏 */}
        <header className="h-16 px-5 flex items-center justify-between border-b border-tech-cyan/10 bg-space-2/60 backdrop-blur-xl z-20">
          <div className="flex items-center gap-5">
            <div>
              <h1 className="text-lg font-bold text-white flex items-center gap-2">
                <Radio className="w-5 h-5 text-tech-cyan" />
                城市户外广告牌智能管控平台
              </h1>
              <p className="text-[11px] text-gray-500">
                {new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索广告牌编号/名称/运营方…"
                className="input-field pl-9 py-2 text-sm"
              />
              {search && filteredBillboards.length > 0 && (
                <div className="absolute top-full mt-1 w-full glass-card max-h-72 overflow-y-auto p-2">
                  {filteredBillboards.slice(0, 8).map((b) => {
                    const expired = isContractExpired(b.id);
                    return (
                    <button
                      key={b.id}
                      onClick={() => setSelectedBillboard(b.id)}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-tech-cyan/10 text-sm transition-all flex items-center gap-2"
                    >
                      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${expired ? 'bg-warn-orange' : b.status === 'online' ? 'bg-data-green' : b.status === 'fault' ? 'bg-alert-red' : 'bg-gray-500'}`} />
                      <span className="font-mono text-tech-cyan text-xs">{b.code}</span>
                      <span className="text-white truncate">{b.name}</span>
                      {expired && <span className="text-[10px] text-warn-orange ml-auto flex-shrink-0">停播</span>}
                    </button>
                    );
                  })}
                </div>
              )}
            </div>
            <button className="relative p-2 rounded-lg border border-white/10 hover:border-tech-cyan/40 text-gray-400 hover:text-tech-cyan transition-all">
              <Bell className="w-5 h-5" />
              {alertItems.length > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-alert-red animate-pulse" />
              )}
            </button>
          </div>
        </header>

        {/* 预警条 */}
        <AnimatePresence>
          {alertsVisible && alertItems.length > 0 && (
            <motion.div
              initial={{ y: -40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -40, opacity: 0 }}
              className={`h-10 px-5 flex items-center justify-between text-sm border-b z-10
                ${alertItems[alertIdx].type === 'error'
                  ? 'bg-alert-red/10 border-alert-red/20 text-alert-red'
                  : alertItems[alertIdx].type === 'warn'
                  ? 'bg-warn-orange/10 border-warn-orange/20 text-warn-orange'
                  : 'bg-tech-cyan/10 border-tech-cyan/20 text-tech-cyan'}`}
            >
              <div className="flex items-center gap-2">
                <AlertOctagon className="w-4 h-4" />
                <AnimatePresence mode="wait">
                  <motion.span
                    key={alertIdx}
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                  >
                    {alertItems[alertIdx].msg}
                  </motion.span>
                </AnimatePresence>
              </div>
              <button
                onClick={() => setAlertsVisible(false)}
                className="p-1 hover:bg-white/10 rounded opacity-70"
              >
                ×
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 3D 场景 */}
        <div className="flex-1 relative">
          <Scene3D onSelectBillboard={(id) => setSelectedBillboard(id)} />

          {/* 广告牌详情抽屉 */}
          <AnimatePresence>
            {selectedBillboard && (
              <BillboardDetail
                key={selectedBillboard.id}
                billboard={selectedBillboard}
                onClose={() => setSelectedBillboard(null)}
              />
            )}
          </AnimatePresence>

          {/* 顶部工具栏 */}
          <div className="absolute top-4 left-24 right-4 flex justify-between items-start z-10 pointer-events-none">
            <div className="glass-card p-2 flex gap-1.5 pointer-events-auto">
              {viewOptions.map((v) => (
                <button
                  key={v.key}
                  onClick={() => setCurrentView(v.key)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5
                    ${currentView === v.key
                      ? 'bg-tech-cyan/20 text-tech-cyan border border-tech-cyan/40 shadow-glow-cyan'
                      : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'}`}
                >
                  {v.key === 'overview' ? <Navigation className="w-3.5 h-3.5" /> : v.key === 'commercial' ? <PlayCircle className="w-3.5 h-3.5" /> : v.key === 'mainroad' ? <Map className="w-3.5 h-3.5" /> : v.key === 'community' ? <Users className="w-3.5 h-3.5" /> : <Zap className="w-3.5 h-3.5" />}
                  {v.label}
                </button>
              ))}
            </div>

            <div className="glass-card p-2 flex gap-1 pointer-events-auto">
              <ToolBtn active={heatmapVisible} onClick={toggleHeatmap} label="热力图" icon={ThermometerSun} />
              <ToolBtn active={priceColorVisible} onClick={togglePriceColor} label="价格分层" icon={Filter} />
              <ToolBtn active={labelsVisible} onClick={toggleLabels} label="标签" icon={Eye} />
              <div className="w-px bg-white/10 mx-1" />
              <button
                onClick={toggleCruise}
                className={`px-3 py-1.5 rounded-lg text-xs transition-all flex items-center gap-1.5
                  ${cruiseMode
                    ? 'bg-heat-yellow/20 text-heat-yellow border border-heat-yellow/40 shadow-[0_0_16px_rgba(255,193,7,0.25)]'
                    : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'}`}
              >
                <Camera className="w-3.5 h-3.5" />
                {cruiseMode ? `巡航 ${cruiseSpeed}x` : '巡航'}
              </button>
              {cruiseMode && (
                <input
                  type="range"
                  min={0.5} max={3} step={0.5}
                  value={cruiseSpeed}
                  onChange={(e) => setCruiseSpeed(Number(e.target.value))}
                  className="w-16 accent-heat-yellow"
                />
              )}
            </div>
          </div>

          {/* 右上统计卡片 */}
          <div className="absolute top-20 right-4 w-64 space-y-2 z-10 pointer-events-none">
            <div className="glass-card p-3 pointer-events-auto">
              <div className="section-title mb-2">
                <Layers className="w-3.5 h-3.5" />
                广告牌总览
              </div>
              <div className="grid grid-cols-4 gap-2">
                <MiniStat label="总数" value={stats.total} color="text-white" />
                <MiniStat label="在线" value={stats.online} color="text-data-green" />
                <MiniStat label="故障" value={stats.fault} color="text-alert-red" />
                <MiniStat label="停播" value={stats.expiredStopped} color="text-warn-orange" />
              </div>
              <div className="mt-2.5 h-1 rounded-full bg-space-3 overflow-hidden flex">
                <div className="h-full bg-data-green" style={{ width: `${(stats.online / stats.total) * 100}%` }} />
                <div className="h-full bg-alert-red" style={{ width: `${(stats.fault / stats.total) * 100}%` }} />
              </div>
            </div>
            <div className="glass-card p-3 pointer-events-auto">
              <div className="section-title mb-2">
                <Activity className="w-3.5 h-3.5" />
                实时运行数据
              </div>
              <div className="space-y-2 text-xs">
                <Row label="今日累计播放" value={<span className="text-tech-cyan font-mono">{stats.daily.toLocaleString()}</span>} />
                <Row label="覆盖实时人流" value={<span className="text-heat-yellow font-mono">{stats.totalPed.toLocaleString()}</span>} />
                <Row label="待审批素材" value={<span className="text-warn-orange font-mono">{stats.pendingReview}</span>} />
                <Row label="活跃工单" value={<span className="text-alert-red font-mono">{stats.pendingOrders}</span>} />
              </div>
            </div>
          </div>

          {/* 右下广告牌快速列表 */}
          <div className="absolute bottom-4 right-4 w-80 glass-card z-10 pointer-events-auto">
            <div className="px-3 py-2.5 border-b border-white/5 flex items-center justify-between">
              <div className="section-title">
                <Radio className="w-3.5 h-3.5" />
                广告牌列表 · {billboards.length}
              </div>
              <ChevronRight className="w-4 h-4 text-gray-500" />
            </div>
            <div className="max-h-44 overflow-y-auto p-1.5 space-y-1">
              {billboards.slice(0, 12).map((b) => {
                const expired = isContractExpired(b.id);
                return (
                <button
                  key={b.id}
                  onClick={() => setSelectedBillboard(b.id)}
                  className={`w-full flex items-center gap-2 p-2 rounded-lg transition-all text-left
                    ${selectedBillboardId === b.id ? 'bg-tech-cyan/15 border border-tech-cyan/30' : 'hover:bg-white/5 border border-transparent'}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                    expired ? 'bg-warn-orange animate-blink-orange' : b.status === 'online' ? 'bg-data-green' : b.status === 'fault' ? 'bg-alert-red animate-pulse' : 'bg-gray-500'
                  }`} />
                  <span className="font-mono text-[10px] text-tech-cyan/90 flex-shrink-0">{b.code}</span>
                  <span className="text-xs text-white/90 truncate flex-1">{b.name}</span>
                  {expired ? (
                    <span className="text-[10px] font-mono text-warn-orange flex-shrink-0">停播</span>
                  ) : (
                    <span className="text-[10px] font-mono text-gray-500 flex-shrink-0">{b.dailyPlayCount}</span>
                  )}
                </button>
                );
              })}
            </div>
          </div>

          <PriceLegend />

          {/* 底部状态栏 */}
          <div className="absolute bottom-0 left-4 right-96 h-8 flex items-center justify-between px-3 text-[11px] text-gray-500 border-t border-tech-cyan/10 bg-space-2/60 backdrop-blur-sm z-10">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-data-green animate-pulse" />
                系统运行正常
              </span>
              <span>FPS: <span className="text-data-green font-mono">60</span></span>
              <span>已加载模型: <span className="text-tech-cyan font-mono">{billboards.length}</span></span>
            </div>
            <div className="flex items-center gap-4">
              <span>数据同步: <span className="text-data-green font-mono">实时</span></span>
              <span>当前视角: <span className="text-tech-cyan">{viewOptions.find(v => v.key === currentView)?.label}</span></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ToolBtn({ active, onClick, label, icon: Icon }: { active: boolean; onClick: () => void; label: string; icon: any }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-xs transition-all flex items-center gap-1.5
        ${active
          ? 'bg-tech-cyan/20 text-tech-cyan border border-tech-cyan/40 shadow-[0_0_12px_rgba(0,212,255,0.2)]'
          : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'}`}
    >
      <Icon className="w-3.5 h-3.5" />
      {label}
    </button>
  );
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="text-center p-1.5 rounded-lg bg-space-3/40">
      <div className={`text-lg font-bold font-mono ${color}`}>{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-gray-400">{label}</span>
      {value}
    </div>
  );
}
