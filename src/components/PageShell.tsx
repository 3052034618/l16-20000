import { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Map, FileCheck, ClipboardList, FileSignature, AlertOctagon, BarChart2, LogOut, Activity, Users, Upload } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/useAuthStore';
import type { UserRole } from '@/types';

const navItems: { key: string; path: string; label: string; icon: typeof Map; roles: UserRole[] }[] = [
  { key: 'dashboard', path: '/', label: '3D可视化', icon: Map, roles: ['advertiser', 'operator', 'regulator'] },
  { key: 'upload', path: '/approval?tab=upload', label: '素材提交', icon: Upload, roles: ['advertiser'] },
  { key: 'approval', path: '/approval', label: '审批中心', icon: FileCheck, roles: ['operator', 'regulator'] },
  { key: 'workorders', path: '/workorders', label: '工单中心', icon: ClipboardList, roles: ['operator'] },
  { key: 'contracts', path: '/contracts', label: '合同管理', icon: FileSignature, roles: ['advertiser', 'operator', 'regulator'] },
  { key: 'monitor', path: '/monitor', label: '监管预警', icon: AlertOctagon, roles: ['regulator'] },
  { key: 'reports', path: '/reports', label: '数据报表', icon: BarChart2, roles: ['advertiser', 'operator', 'regulator'] },
];

export default function PageShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, logout } = useAuthStore();

  if (!currentUser) return null;
  const availableNav = navItems.filter((n) => n.roles.includes(currentUser.role));

  return (
    <div className="relative w-full h-full bg-deep-space overflow-hidden flex">
      <div className="particles-bg" />
      <div className="grid-overlay" />

      <aside className="w-20 h-full bg-space-2/80 backdrop-blur-xl border-r border-tech-cyan/15 flex flex-col items-center py-5 z-20 relative">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-tech-cyan/30 to-tech-cyan/5 border border-tech-cyan/40 flex items-center justify-center shadow-glow-cyan mb-6">
          <Activity className="w-6 h-6 text-tech-cyan" />
        </div>

        <div className="flex-1 flex flex-col gap-2 w-full px-2">
          {availableNav.map((nav) => {
            const Icon = nav.icon;
            const active = nav.path === '/'
              ? location.pathname === '/'
              : nav.key === 'upload'
                ? location.pathname === '/approval' && location.search.includes('tab=upload')
                : location.pathname === nav.path;
            return (
              <button
                key={nav.key}
                onClick={() => navigate(nav.path)}
                className={`group relative w-full py-3 rounded-xl flex flex-col items-center gap-1 transition-all
                  ${active
                    ? 'bg-tech-cyan/15 border border-tech-cyan/40 shadow-glow-cyan text-tech-cyan'
                    : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'}`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px]">{nav.label}</span>
                {active && <span className="absolute -left-[9px] top-1/2 -translate-y-1/2 w-1 h-8 bg-tech-cyan rounded-r-full shadow-glow-cyan" />}
              </button>
            );
          })}
        </div>

        <div className="w-full flex flex-col items-center gap-3">
          <div className="relative">
            <img src={currentUser.avatar} alt="" className="w-10 h-10 rounded-full border-2 border-tech-cyan/40 bg-space-3" />
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-data-green border-2 border-space-2" />
          </div>
          <div className="text-[10px] text-gray-400 text-center leading-tight">
            <div className="text-white/90 font-medium">{currentUser.name}</div>
            <div>{{ advertiser: '广告商', operator: '运营公司', regulator: '城管部门' }[currentUser.role]}</div>
          </div>
          <button onClick={logout} className="p-2 rounded-lg text-gray-500 hover:text-alert-red hover:bg-alert-red/10 transition-all" title="退出登录">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 relative">
        <header className="h-16 px-6 flex items-center justify-between border-b border-tech-cyan/10 bg-space-2/60 backdrop-blur-xl z-20">
          <div>
            <h1 className="text-lg font-bold text-white">{title}</h1>
            {subtitle && <p className="text-[11px] text-gray-500">{subtitle}</p>}
          </div>
          <div className="text-[11px] text-gray-500">
            {new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}
          </div>
        </header>

        <motion.main
          key={title}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="flex-1 min-h-0 overflow-hidden relative"
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}
