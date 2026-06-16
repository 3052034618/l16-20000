import { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check, X, Clock, FileImage, Search, Filter, ChevronDown,
  Send, MessageSquare, User, Calendar, Eye, ArrowLeft, ShieldCheck, AlertTriangle,
  Upload, Plus, Image, Film,
} from 'lucide-react';
import { useContentStore } from '@/stores/useContentStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSearchParams } from 'react-router-dom';
import type { AdvertContent, ContentStatus, UserRole } from '@/types';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import PageShell from '@/components/PageShell';

const statusConfig: Record<ContentStatus, { label: string; color: string; bg: string; border: string; icon: any }> = {
  pending: { label: '待初审', color: 'text-heat-yellow', bg: 'bg-heat-yellow/10', border: 'border-heat-yellow/30', icon: Clock },
  approved_first: { label: '待终审', color: 'text-tech-cyan', bg: 'bg-tech-cyan/10', border: 'border-tech-cyan/30', icon: ShieldCheck },
  approved_final: { label: '终审通过', color: 'text-data-green', bg: 'bg-data-green/10', border: 'border-data-green/30', icon: Check },
  rejected: { label: '已退回', color: 'text-alert-red', bg: 'bg-alert-red/10', border: 'border-alert-red/30', icon: X },
  playing: { label: '播放中', color: 'text-purple-400', bg: 'bg-purple-400/10', border: 'border-purple-400/30', icon: Eye },
  removed: { label: '已下架', color: 'text-gray-500', bg: 'bg-gray-500/10', border: 'border-gray-500/30', icon: AlertTriangle },
};

export default function ApprovalCenter() {
  const { contents, filterStatus, setFilterStatus, searchQuery, setSearchQuery, uploadContent, firstReview, finalReview, removeViolation } = useContentStore();
  const { currentUser } = useAuthStore();
  const [searchParams] = useSearchParams();
  const [selected, setSelected] = useState<AdvertContent | null>(null);
  const [reviewText, setReviewText] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadMediaType, setUploadMediaType] = useState<'image' | 'video'>('image');
  const [uploadPreview, setUploadPreview] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const role: UserRole | undefined = currentUser?.role;
  const isAdvertiser = role === 'advertiser';
  const isOperator = role === 'operator';
  const isRegulator = role === 'regulator';

  useEffect(() => {
    if (searchParams.get('tab') === 'upload' && isAdvertiser) {
      setShowUpload(true);
    }
  }, [searchParams, isAdvertiser]);

  const canFirstReview = isOperator;
  const canFinalReview = isRegulator;

  const filtered = useMemo(() => {
    let list = [...contents];
    if (filterStatus !== 'all') list = list.filter((c) => c.status === filterStatus);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter((c) => c.title.toLowerCase().includes(q) || c.advertiserName.toLowerCase().includes(q));
    }
    return list.sort((a, b) => new Date(b.submitTime).getTime() - new Date(a.submitTime).getTime());
  }, [contents, filterStatus, searchQuery]);

  const stats = useMemo(() => ({
    total: contents.length,
    pending: contents.filter((c) => c.status === 'pending').length,
    final: contents.filter((c) => c.status === 'approved_first').length,
    passed: contents.filter((c) => c.status === 'approved_final' || c.status === 'playing').length,
    rejected: contents.filter((c) => c.status === 'rejected').length,
  }), [contents]);

  const doReview = (approved: boolean) => {
    if (!selected) return;
    const comments = reviewText || (approved ? '内容合规，审核通过' : '请调整后重新提交');
    if (selected.status === 'pending' && canFirstReview) {
      firstReview(selected.id, approved, comments);
    } else if (selected.status === 'approved_first' && canFinalReview) {
      finalReview(selected.id, approved, comments);
    }
    setReviewText('');
    setSelected(null);
  };

  const handleFileSelect = () => {
    const seed = Date.now();
    setUploadPreview(`https://picsum.photos/seed/${seed}/800/450`);
  };

  const handleUploadSubmit = () => {
    if (!uploadTitle.trim()) return;
    uploadContent({
      title: uploadTitle.trim(),
      mediaType: uploadMediaType,
      mediaUrl: uploadPreview || `https://picsum.photos/seed/${Date.now()}/800/450`,
      thumbnail: uploadPreview || `https://picsum.photos/seed/${Date.now()}/200/100`,
    });
    setUploadTitle('');
    setUploadMediaType('image');
    setUploadPreview('');
    setShowUpload(false);
  };

  return (
    <PageShell title="素材审批中心" subtitle="广告素材两级审批流程管理">
      <div className="h-full flex flex-col gap-4 p-6">
        <div className="grid grid-cols-5 gap-3">
          <StatCard label="素材总数" value={stats.total} accent="cyan" />
          <StatCard label="待初审" value={stats.pending} accent="yellow" pulse={stats.pending > 0} />
          <StatCard label="待终审" value={stats.final} accent="cyan" pulse={stats.final > 0} />
          <StatCard label="已通过" value={stats.passed} accent="green" />
          <StatCard label="已退回" value={stats.rejected} accent="red" />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex gap-2 overflow-x-auto">
            <FilterBtn active={filterStatus === 'all'} onClick={() => setFilterStatus('all')} label="全部" count={stats.total} />
            <FilterBtn active={filterStatus === 'pending'} onClick={() => setFilterStatus('pending')} label="待初审" count={stats.pending} accent="yellow" />
            <FilterBtn active={filterStatus === 'approved_first'} onClick={() => setFilterStatus('approved_first')} label="待终审" count={stats.final} accent="cyan" />
            <FilterBtn active={filterStatus === 'rejected'} onClick={() => setFilterStatus('rejected')} label="已退回" count={stats.rejected} accent="red" />
          </div>
          <div className="flex items-center gap-2">
            <div className="w-64 relative flex-shrink-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索素材/广告商"
                className="input-field pl-9 py-2 text-sm"
              />
            </div>
            {isAdvertiser && (
              <button
                onClick={() => setShowUpload(!showUpload)}
                className="btn-primary flex items-center gap-1.5 flex-shrink-0"
              >
                <Plus className="w-4 h-4" />
                提交素材
              </button>
            )}
          </div>
        </div>

        <AnimatePresence>
          {showUpload && isAdvertiser && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="glass-card p-5 space-y-4">
                <div className="section-title">
                  <Upload className="w-4 h-4" /> 提交新广告素材
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">素材标题 *</label>
                      <input
                        value={uploadTitle}
                        onChange={(e) => setUploadTitle(e.target.value)}
                        placeholder="请输入广告素材标题"
                        className="input-field text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">素材类型</label>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setUploadMediaType('image')}
                          className={`flex-1 py-2 rounded-lg text-sm transition-all flex items-center justify-center gap-2 border ${
                            uploadMediaType === 'image'
                              ? 'bg-tech-cyan/15 text-tech-cyan border-tech-cyan/40'
                              : 'text-gray-400 hover:text-white hover:bg-white/5 border-white/10'
                          }`}
                        >
                          <Image className="w-4 h-4" /> 图片
                        </button>
                        <button
                          onClick={() => setUploadMediaType('video')}
                          className={`flex-1 py-2 rounded-lg text-sm transition-all flex items-center justify-center gap-2 border ${
                            uploadMediaType === 'video'
                              ? 'bg-tech-cyan/15 text-tech-cyan border-tech-cyan/40'
                              : 'text-gray-400 hover:text-white hover:bg-white/5 border-white/10'
                          }`}
                        >
                          <Film className="w-4 h-4" /> 视频
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">选择素材文件</label>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={uploadMediaType === 'image' ? 'image/*' : 'video/*'}
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full py-3 rounded-lg border border-dashed border-tech-cyan/30 text-gray-400 hover:text-tech-cyan hover:border-tech-cyan/60 transition-all flex items-center justify-center gap-2 text-sm"
                      >
                        <Upload className="w-4 h-4" />
                        {uploadPreview ? '已选择文件（点击重新选择）' : '点击选择图片或视频文件'}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">素材预览</label>
                    <div
                      className="aspect-video rounded-xl border border-white/10 overflow-hidden flex items-center justify-center"
                      style={{
                        background: uploadPreview
                          ? `url(${uploadPreview}) center/cover`
                          : 'linear-gradient(135deg, #0D2137, #1E3A5F)',
                      }}
                    >
                      {!uploadPreview && (
                        <div className="text-center">
                          <FileImage className="w-12 h-12 text-tech-cyan/30 mx-auto mb-2" />
                          <p className="text-xs text-gray-500">选择文件后在此预览</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 justify-end pt-2">
                  <button onClick={() => setShowUpload(false)} className="px-4 py-2 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-white/5 border border-white/10 transition-all">
                    取消
                  </button>
                  <button
                    onClick={handleUploadSubmit}
                    disabled={!uploadTitle.trim()}
                    className="btn-primary flex items-center gap-1.5 disabled:opacity-40"
                  >
                    <Send className="w-4 h-4" /> 提交至待初审
                  </button>
                </div>
                <p className="text-[10px] text-gray-500">
                  提交后将进入运营公司初审 → 城管部门终审流程，审核通过后自动分配播放时段
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex-1 grid grid-cols-5 gap-4 min-h-0">
          <div className="col-span-3 glass-card overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b border-white/5 section-title">
              <FileImage className="w-4 h-4" /> 素材列表 · {filtered.length}
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {filtered.length === 0 && (
                <div className="h-full flex items-center justify-center text-gray-500 text-sm py-20">暂无数据</div>
              )}
              {filtered.map((c, i) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02 }}
                  onClick={() => setSelected(c)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex gap-3
                    ${selected?.id === c.id
                      ? 'bg-tech-cyan/10 border-tech-cyan/40 shadow-glow-cyan'
                      : 'bg-space-3/30 border-white/5 hover:border-tech-cyan/25 hover:bg-white/[0.02]'}`}
                >
                  <div
                    className="w-28 h-16 rounded-lg flex-shrink-0 overflow-hidden border border-white/10"
                    style={{
                      background: `linear-gradient(135deg, #0D2137, #1E3A5F), url(${c.thumbnail}) center/cover`,
                      backgroundBlendMode: 'overlay',
                    }}
                  >
                    <div className="w-full h-full flex items-center justify-center">
                      <FileImage className="w-6 h-6 text-tech-cyan/60" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-white font-medium truncate">{c.title}</h4>
                      {(() => { const cfg = statusConfig[c.status]; const I = cfg.icon; return (
                        <span className={`chip ${cfg.bg} ${cfg.color} border ${cfg.border} flex items-center gap-1 flex-shrink-0`}>
                          <I className="w-3 h-3" />{cfg.label}
                        </span>
                      );})()}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-400">
                      <span className="flex items-center gap-1"><User className="w-3 h-3" />{c.advertiserName}</span>
                      <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />
                        {format(new Date(c.submitTime), 'MM-dd HH:mm', { locale: zhCN })}
                      </span>
                      <span className="text-gray-500">{c.mediaType === 'video' ? '视频' : '图片'}</span>
                    </div>
                    {c.firstReview && (
                      <div className="mt-1.5 text-[10px] text-gray-500 truncate">
                        初审: {c.firstReview.approved ? `✓ ${c.firstReview.reviewerName}` : `✗ ${c.firstReview.comments.slice(0, 20)}`}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="col-span-2 glass-card overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b border-white/5 flex items-center justify-between">
              <div className="section-title"><Eye className="w-4 h-4" /> 审核详情</div>
              {selected && (
                <button onClick={() => setSelected(null)} className="text-xs text-gray-500 hover:text-white">
                  <ArrowLeft className="w-3.5 h-3.5 inline mr-1" />返回
                </button>
              )}
            </div>
            {selected ? (
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <div
                  className="aspect-video rounded-xl overflow-hidden border border-white/10"
                  style={{
                    background: `linear-gradient(135deg, #0D2137, #1E3A5F), url(${selected.mediaUrl}) center/cover`,
                    backgroundBlendMode: 'overlay',
                  }}
                >
                  <div className="w-full h-full flex items-center justify-center">
                    <Eye className="w-10 h-10 text-tech-cyan/40" />
                  </div>
                </div>
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className="text-lg font-bold text-white">{selected.title}</h3>
                    {(() => { const cfg = statusConfig[selected.status]; const I = cfg.icon; return (
                      <span className={`chip ${cfg.bg} ${cfg.color} border ${cfg.border}`}>
                        <I className="w-3 h-3 mr-1" />{cfg.label}
                      </span>
                    );})()}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-gray-400">
                    <div>广告商: <span className="text-white">{selected.advertiserName}</span></div>
                    <div>素材类型: <span className="text-white">{selected.mediaType === 'video' ? '视频' : '图片'}</span></div>
                    <div>提交时间: <span className="text-white">{format(new Date(selected.submitTime), 'yyyy-MM-dd HH:mm', { locale: zhCN })}</span></div>
                    <div>分配时段: <span className="text-white">{selected.assignedSlots.length}个</span></div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="section-title text-[11px]"><MessageSquare className="w-3 h-3" /> 审批流程时间线</div>
                  <div className="space-y-2 pl-2 border-l border-tech-cyan/20">
                    <TimelineNode
                      ok
                      title="广告商提交素材"
                      by={selected.advertiserName}
                      time={format(new Date(selected.submitTime), 'MM-dd HH:mm', { locale: zhCN })}
                    />
                    {selected.firstReview && (
                      <TimelineNode
                        ok={selected.firstReview.approved}
                        title={selected.firstReview.approved ? '运营初审通过' : '初审未通过'}
                        by={selected.firstReview.reviewerName}
                        time={format(new Date(selected.firstReview.reviewTime), 'MM-dd HH:mm', { locale: zhCN })}
                        comment={selected.firstReview.comments}
                      />
                    )}
                    {selected.finalReview && (
                      <TimelineNode
                        ok={selected.finalReview.approved}
                        title={selected.finalReview.approved ? '城管终审通过（已分配播放时段）' : '终审未通过'}
                        by={selected.finalReview.reviewerName}
                        time={format(new Date(selected.finalReview.reviewTime), 'MM-dd HH:mm', { locale: zhCN })}
                        comment={selected.finalReview.comments}
                      />
                    )}
                    {!selected.firstReview && selected.status === 'pending' && (
                      <TimelineNode title="等待运营公司初审" pending />
                    )}
                    {selected.status === 'approved_first' && !selected.finalReview && (
                      <TimelineNode title="等待城管部门终审" pending />
                    )}
                  </div>
                </div>

                {selected.status === 'pending' && canFirstReview && (
                  <div className="pt-3 border-t border-white/5 space-y-3">
                    <div className="flex items-center gap-2 text-xs text-heat-yellow">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      当前为运营初审阶段 — 仅运营公司可操作
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">初审意见</label>
                      <textarea
                        value={reviewText}
                        onChange={(e) => setReviewText(e.target.value)}
                        rows={3}
                        className="input-field resize-none text-sm"
                        placeholder="请输入审核意见（可选）"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => doReview(false)} className="btn-danger text-sm py-2 flex items-center justify-center gap-1.5">
                        <X className="w-4 h-4" /> 退回
                      </button>
                      <button onClick={() => doReview(true)} className="btn-primary text-sm py-2 flex items-center justify-center gap-1.5">
                        <Check className="w-4 h-4" /> 初审通过
                      </button>
                    </div>
                  </div>
                )}

                {selected.status === 'approved_first' && canFinalReview && (
                  <div className="pt-3 border-t border-white/5 space-y-3">
                    <div className="flex items-center gap-2 text-xs text-tech-cyan">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      当前为城管终审阶段 — 仅城管部门可操作
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 mb-1 block">终审意见</label>
                      <textarea
                        value={reviewText}
                        onChange={(e) => setReviewText(e.target.value)}
                        rows={3}
                        className="input-field resize-none text-sm"
                        placeholder="请输入审核意见（可选）"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => doReview(false)} className="btn-danger text-sm py-2 flex items-center justify-center gap-1.5">
                        <X className="w-4 h-4" /> 退回
                      </button>
                      <button onClick={() => doReview(true)} className="btn-primary text-sm py-2 flex items-center justify-center gap-1.5">
                        <Check className="w-4 h-4" /> 终审通过
                      </button>
                    </div>
                  </div>
                )}

                {selected.status === 'pending' && !canFirstReview && (
                  <div className="p-3 rounded-lg bg-space-3/40 border border-white/10 text-xs text-gray-400 text-center">
                    {isRegulator ? '此素材待运营公司初审，城管部门不可代为初审' : '此素材待运营公司初审'}
                  </div>
                )}

                {selected.status === 'approved_first' && !canFinalReview && (
                  <div className="p-3 rounded-lg bg-space-3/40 border border-white/10 text-xs text-gray-400 text-center">
                    {isOperator ? '此素材待城管部门终审，运营公司不可代为终审' : '此素材待城管部门终审'}
                  </div>
                )}

                {isRegulator && (selected.status === 'playing' || selected.status === 'approved_final') && (
                  <button
                    onClick={() => { removeViolation(selected.id, '监管中心判定内容违规，强制下架'); setSelected(null); }}
                    className="btn-danger w-full text-sm flex items-center justify-center gap-1.5"
                  >
                    <AlertTriangle className="w-4 h-4" /> 强制下架（违规处理）
                  </button>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-gray-500 text-sm gap-3">
                <div className="w-16 h-16 rounded-full bg-tech-cyan/5 flex items-center justify-center border border-tech-cyan/10">
                  <ChevronDown className="w-8 h-8 text-tech-cyan/40" />
                </div>
                <p>从左侧选择素材查看详情</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  );
}

function StatCard({ label, value, accent, pulse }: { label: string; value: number; accent: 'cyan' | 'yellow' | 'green' | 'red' | 'purple'; pulse?: boolean }) {
  const map = {
    cyan: 'from-tech-cyan/20 to-tech-cyan/5 text-tech-cyan border-tech-cyan/30',
    yellow: 'from-heat-yellow/20 to-heat-yellow/5 text-heat-yellow border-heat-yellow/30',
    green: 'from-data-green/20 to-data-green/5 text-data-green border-data-green/30',
    red: 'from-alert-red/20 to-alert-red/5 text-alert-red border-alert-red/30',
    purple: 'from-purple-400/20 to-purple-400/5 text-purple-400 border-purple-400/30',
  };
  return (
    <div className={`glass-card p-4 bg-gradient-to-br ${map[accent]} border ${pulse ? 'animate-pulse-slow' : ''}`}>
      <div className="text-xs text-gray-400 mb-1">{label}</div>
      <div className={`text-3xl font-bold font-mono ${map[accent].split(' ')[2]}`}>{value}</div>
    </div>
  );
}

function FilterBtn({ active, onClick, label, count, accent }: { active: boolean; onClick: () => void; label: string; count: number; accent?: 'cyan' | 'yellow' | 'red' }) {
  const accentMap: any = {
    yellow: 'text-heat-yellow border-heat-yellow/40 bg-heat-yellow/10',
    cyan: 'text-tech-cyan border-tech-cyan/40 bg-tech-cyan/10',
    red: 'text-alert-red border-alert-red/40 bg-alert-red/10',
  };
  return (
    <button
      onClick={onClick}
      className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 border flex-shrink-0
        ${active
          ? accent ? accentMap[accent] + ' shadow-glow-cyan' : 'bg-tech-cyan/15 text-tech-cyan border-tech-cyan/40'
          : 'text-gray-400 hover:text-white hover:bg-white/5 border-transparent'}`}
    >
      {label}<span className="font-mono opacity-70">{count}</span>
    </button>
  );
}

function TimelineNode({ ok, pending, title, by, time, comment }: any) {
  return (
    <div className="relative pl-5 pb-2 last:pb-0">
      <span className={`absolute -left-[7px] top-1.5 w-3 h-3 rounded-full border-2 ${
        pending ? 'bg-space-2 border-gray-500 animate-pulse'
          : ok ? 'bg-data-green border-data-green shadow-[0_0_8px_rgba(0,227,150,0.5)]'
          : 'bg-alert-red border-alert-red shadow-[0_0_8px_rgba(255,61,87,0.5)]'
      }`} />
      <div className={`text-sm font-medium ${pending ? 'text-gray-500' : 'text-white'}`}>{title}</div>
      {!pending && by && (
        <div className="text-[11px] text-gray-500 mt-0.5">{by} · {time}</div>
      )}
      {comment && (
        <div className="mt-1.5 p-2 rounded-lg bg-space-3/50 border border-white/5 text-[11px] text-gray-300">
          <MessageSquare className="w-3 h-3 inline mr-1 opacity-60" />{comment}
        </div>
      )}
    </div>
  );
}
