import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Shield, Camera, User, Building2, Landmark, Fingerprint, EyeIcon } from 'lucide-react';
import type { UserRole } from '@/types';
import { useAuthStore } from '@/stores/useAuthStore';

const roleConfig: { role: UserRole; label: string; desc: string; icon: typeof User; color: string }[] = [
  { role: 'advertiser', label: '广告商', desc: '上传素材·查看报表·合同管理', icon: Building2, color: 'from-tech-cyan/20 to-tech-cyan/5' },
  { role: 'operator', label: '运营公司', desc: '广告牌管理·初审·工单调度', icon: Landmark, color: 'from-heat-yellow/20 to-heat-yellow/5' },
  { role: 'regulator', label: '城管部门', desc: '终审·全网监管·系统配置', icon: Shield, color: 'from-data-green/20 to-data-green/5' },
];

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [useFacial, setUseFacial] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { selectedRole, setSelectedRole, login, startFacialScan, facialScanning, facialVerified, cancelFacialScan } = useAuthStore();

  useEffect(() => {
    if (useFacial && selectedRole && !facialVerified && !facialScanning) {
      startFacialScan();
    }
    if (!useFacial) {
      cancelFacialScan();
    }
  }, [useFacial, selectedRole]);

  const handleLogin = async () => {
    if (!selectedRole) {
      setError('请先选择登录角色');
      return;
    }
    setLoading(true);
    setError('');
    const ok = await login(selectedRole, useFacial, username, password);
    setLoading(false);
    if (!ok) {
      setError(useFacial ? '人脸识别未完成，请等待扫描结束' : '账号密码错误（密码需4位以上）');
    }
  };

  return (
    <div className="relative w-full h-full bg-deep-space overflow-hidden">
      <div className="particles-bg" />
      <div className="grid-overlay" />
      
      <div className="absolute inset-0 flex items-center justify-center px-4">
        <div className="w-full max-w-5xl grid md:grid-cols-2 gap-8 items-center">
          
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="hidden md:flex flex-col gap-6"
          >
            <div className="flex items-center gap-3">
              <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-tech-cyan/30 to-tech-cyan/5 border border-tech-cyan/30 flex items-center justify-center shadow-glow-cyan">
                <EyeIcon className="w-7 h-7 text-tech-cyan" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white tracking-wide">城市广告智慧管控</h1>
                <p className="text-tech-cyan/70 text-sm">Smart Outdoor Billboard Platform</p>
              </div>
            </div>
            
            <div>
              <h2 className="text-4xl font-bold text-white leading-tight">
                全场景3D可视化
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-tech-cyan to-heat-yellow">
                  智能投放与综合监管
                </span>
              </h2>
              <p className="mt-4 text-gray-400 leading-relaxed">
                覆盖商业区、主干道、社区及监管中心全场景。基于人流热力图智能调整价格排期，
                三级审批流程确保内容合规，故障自动派单、无人机巡检闭环管理。
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2">
              {[
                { k: '广告牌', v: '500+' },
                { k: '日播放量', v: '800K' },
                { k: '监管效率', v: '↑ 70%' },
              ].map((s, i) => (
                <motion.div
                  key={s.k}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + i * 0.1 }}
                  className="stat-card text-center"
                >
                  <div className="text-2xl font-bold text-tech-cyan font-mono">{s.v}</div>
                  <div className="text-xs text-gray-400 mt-1">{s.k}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="glass-card p-8 shadow-2xl relative overflow-hidden"
          >
            <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-tech-cyan/10 blur-3xl" />
            
            <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <Fingerprint className="w-5 h-5 text-tech-cyan" />
              安全登录
            </h3>

            <div className="mb-6">
              <label className="text-xs text-gray-400 mb-2 block">选择角色身份</label>
              <div className="grid grid-cols-3 gap-2">
                {roleConfig.map((cfg) => {
                  const Icon = cfg.icon;
                  const active = selectedRole === cfg.role;
                  return (
                    <button
                      key={cfg.role}
                      onClick={() => setSelectedRole(cfg.role)}
                      className={`relative p-3 rounded-xl border transition-all duration-300 text-left
                        ${active
                          ? 'border-tech-cyan/60 bg-gradient-to-br ' + cfg.color + ' shadow-glow-cyan'
                          : 'border-white/10 bg-space-3/40 hover:border-tech-cyan/30'}`}
                    >
                      <Icon className={`w-5 h-5 mb-1 ${active ? 'text-tech-cyan' : 'text-gray-400'}`} />
                      <div className={`text-sm font-medium ${active ? 'text-white' : 'text-gray-300'}`}>
                        {cfg.label}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-2 mb-5 p-1 bg-space-3/40 rounded-lg">
              <button
                onClick={() => setUseFacial(true)}
                className={`flex-1 py-2 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-2
                  ${useFacial ? 'bg-tech-cyan/20 text-tech-cyan border border-tech-cyan/40' : 'text-gray-400 hover:text-white'}`}
              >
                <Camera className="w-4 h-4" />
                人脸识别
              </button>
              <button
                onClick={() => setUseFacial(false)}
                className={`flex-1 py-2 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-2
                  ${!useFacial ? 'bg-tech-cyan/20 text-tech-cyan border border-tech-cyan/40' : 'text-gray-400 hover:text-white'}`}
              >
                <User className="w-4 h-4" />
                账号密码
              </button>
            </div>

            {useFacial ? (
              <motion.div
                key="facial"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="mb-5"
              >
                <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-space-3 border border-tech-cyan/30">
                  <div className="absolute inset-0 bg-gradient-to-br from-tech-cyan/5 via-transparent to-warn-orange/5" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="relative w-28 h-28">
                      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(0,212,255,0.2)" strokeWidth="2" />
                        <circle
                          cx="50" cy="50" r="44" fill="none"
                          stroke={facialVerified ? '#00E396' : '#00D4FF'}
                          strokeWidth="3"
                          strokeDasharray={`${facialVerified ? 276 : facialScanning ? 200 : 0} 276`}
                          strokeLinecap="round"
                          className="transition-all duration-1000"
                          style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%' }}
                        />
                      </svg>
                      <div className="absolute inset-3 rounded-full border border-dashed border-tech-cyan/40 flex items-center justify-center overflow-hidden">
                        <div className="w-16 h-16 rounded-full bg-tech-cyan/10 flex items-center justify-center">
                          <User className={`w-8 h-8 ${facialVerified ? 'text-data-green' : 'text-tech-cyan/70'}`} />
                        </div>
                      </div>
                      <AnimatePresence>
                        {facialScanning && (
                          <motion.div
                            initial={{ top: 0 }}
                            animate={{ top: '100%' }}
                            transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
                            className="absolute left-2 right-2 h-[2px] bg-gradient-to-r from-transparent via-tech-cyan to-transparent shadow-glow-cyan"
                          />
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 text-center text-xs">
                    {facialScanning ? (
                      <span className="text-tech-cyan animate-pulse">正在识别面部特征…</span>
                    ) : facialVerified ? (
                      <span className="text-data-green flex items-center justify-center gap-1">
                        <Shield className="w-3 h-3" /> 身份认证成功
                      </span>
                    ) : (
                      <span className="text-gray-400">请选择角色以启动识别</span>
                    )}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="pwd"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="space-y-3 mb-5"
              >
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">账号</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="input-field"
                    placeholder="请输入账号（任意填写）"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-400 mb-1 block">密码</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input-field pr-10"
                      placeholder="请输入密码（≥4位）"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-tech-cyan"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 p-3 rounded-lg bg-alert-red/10 border border-alert-red/30 text-alert-red text-sm"
              >
                {error}
              </motion.div>
            )}

            <button
              onClick={handleLogin}
              disabled={loading}
              className="btn-primary w-full py-3 text-base flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <span className="w-5 h-5 rounded-full border-2 border-tech-cyan/30 border-t-tech-cyan animate-spin" />
              ) : (
                <>进入系统 <span className="text-lg">→</span></>
              )}
            </button>

            <p className="mt-4 text-[11px] text-center text-gray-500">
              登录即表示您同意《服务条款》和《隐私政策》，所有操作将被安全审计记录
            </p>
          </motion.div>
        </div>
      </div>

      <div className="absolute bottom-4 left-0 right-0 text-center text-xs text-gray-600">
        © 2026 城市户外广告牌综合管控与智能投放平台  ·  Powered by Three.js + React
      </div>
    </div>
  );
}
