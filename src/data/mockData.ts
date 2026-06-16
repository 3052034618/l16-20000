import type {
  Billboard,
  AdvertContent,
  Contract,
  WorkOrder,
  PlayStats,
  User,
  OperationLog,
  HeatmapPoint,
} from '@/types';

const now = new Date();

export const mockUsers: User[] = [
  {
    id: 'u1',
    name: '张广告商',
    role: 'advertiser',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=advertiser1',
    lastLogin: now,
    permissions: ['content:upload', 'reports:view', 'contracts:view'],
  },
  {
    id: 'u2',
    name: '李运营',
    role: 'operator',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=operator1',
    lastLogin: now,
    permissions: [
      'billboard:manage',
      'content:review_first',
      'workorder:manage',
      'reports:view',
    ],
  },
  {
    id: 'u3',
    name: '王城管',
    role: 'regulator',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=regulator1',
    lastLogin: now,
    permissions: [
      'content:review_final',
      'monitor:view',
      'system:config',
      'users:manage',
      'logs:view',
      'reports:export',
    ],
  },
];

const advertiserNames = ['星辰传媒', '鼎盛广告', '华视传媒', '创意无限', '蓝鲸广告'];
const operatorNames = ['城市之光运营', '智慧城市运营', '天际传媒运营'];
const contentTitles = [
  '夏季新品发布',
  '品牌升级宣传片',
  '开业钜惠活动',
  '双11狂欢节',
  '新品上市预热',
  '周年庆典',
  '限时抢购活动',
  '公益宣传',
  '旅游推广',
  '房地产开盘',
  '汽车新品',
  '美食节推广',
  '电影节宣传',
  '健身俱乐部',
  '教育培训',
];

function randomDate(daysBack: number, daysForward: number = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + Math.floor(Math.random() * (daysForward - daysBack)) + daysBack);
  d.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60));
  return d;
}

export const mockBillboards: Billboard[] = [];

const commercialConfigs = [
  { prefix: 'SY-SMQ', baseX: -60, baseZ: -40, areaName: '商圈中心' },
  { prefix: 'SY-WFJ', baseX: -35, baseZ: -25, areaName: '王府井' },
];
commercialConfigs.forEach((cfg, ci) => {
  for (let i = 0; i < 6; i++) {
    const idx = ci * 6 + i;
    const priceLevel = (Math.floor(Math.random() * 5) + 1) as 1 | 2 | 3 | 4 | 5;
    const basePrice = 8000 + Math.floor(Math.random() * 15000);
    mockBillboards.push({
      id: `bb-com-${idx}`,
      code: `${cfg.prefix}-${String(idx + 1).padStart(3, '0')}`,
      name: `${cfg.areaName}广告牌-${idx + 1}`,
      size: {
        width: 6 + Math.random() * 10,
        height: 3 + Math.random() * 5,
      },
      area: 'commercial',
      position: {
        x: cfg.baseX + (i % 3) * 14 + (Math.random() - 0.5) * 3,
        y: 6 + Math.random() * 8,
        z: cfg.baseZ + Math.floor(i / 3) * 18 + (Math.random() - 0.5) * 3,
      },
      rotation: { x: 0, y: (Math.random() - 0.5) * 0.6, z: 0 },
      lat: 39.9042 + Math.random() * 0.02,
      lng: 116.4074 + Math.random() * 0.02,
      operatorId: 'op1',
      operatorName: operatorNames[0],
      status: Math.random() > 0.15 ? 'online' : (Math.random() > 0.5 ? 'fault' : 'maintenance'),
      currentContentId: `c-${idx}`,
      currentContentTitle: contentTitles[idx % contentTitles.length],
      currentContentThumbnail: `https://picsum.photos/seed/ad${idx}/200/100`,
      dailyPlayCount: 80 + Math.floor(Math.random() * 200),
      realtimePedestrians: 200 + Math.floor(Math.random() * 1500),
      basePrice,
      currentPrice: Math.floor(basePrice * (1 + (priceLevel - 3) * 0.25)),
      priceLevel,
      lastMaintenance: randomDate(-60, -1),
    });
  }
});

const roadConfigs = [
  { prefix: 'SY-CAD', baseX: 0, baseZ: -20, areaName: '长安街', count: 8, vertical: false },
  { prefix: 'SY-JGM', baseX: 50, baseZ: -10, areaName: '建国门大街', count: 6, vertical: false },
];
roadConfigs.forEach((cfg, ci) => {
  const startIdx = 12 + ci * 8;
  for (let i = 0; i < cfg.count; i++) {
    const idx = startIdx + i;
    const priceLevel = (Math.floor(Math.random() * 5) + 1) as 1 | 2 | 3 | 4 | 5;
    const basePrice = 5000 + Math.floor(Math.random() * 12000);
    const t = i / cfg.count;
    mockBillboards.push({
      id: `bb-rd-${idx}`,
      code: `${cfg.prefix}-${String(i + 1).padStart(3, '0')}`,
      name: `${cfg.areaName}广告位-${i + 1}`,
      size: {
        width: 4 + Math.random() * 6,
        height: 2 + Math.random() * 3,
      },
      area: 'mainroad',
      position: {
        x: cfg.vertical ? cfg.baseX + (i % 2 === 0 ? -3 : 3) : cfg.baseX + t * 80 - 40,
        y: 4 + Math.random() * 4,
        z: cfg.vertical ? cfg.baseZ + t * 80 - 40 : cfg.baseZ + (i % 2 === 0 ? -5 : 5),
      },
      rotation: { x: 0, y: cfg.vertical ? (i % 2 === 0 ? Math.PI / 2 : -Math.PI / 2) : (i % 2 === 0 ? Math.PI : 0), z: 0 },
      lat: 39.9042 + Math.random() * 0.02,
      lng: 116.4074 + Math.random() * 0.02,
      operatorId: 'op2',
      operatorName: operatorNames[1 % operatorNames.length],
      status: Math.random() > 0.1 ? 'online' : 'fault',
      currentContentId: `c-${idx}`,
      currentContentTitle: contentTitles[idx % contentTitles.length],
      currentContentThumbnail: `https://picsum.photos/seed/ad${idx}/200/100`,
      dailyPlayCount: 100 + Math.floor(Math.random() * 300),
      realtimePedestrians: 500 + Math.floor(Math.random() * 3000),
      basePrice,
      currentPrice: Math.floor(basePrice * (1 + (priceLevel - 3) * 0.25)),
      priceLevel,
      lastMaintenance: randomDate(-90, -5),
    });
  }
});

const communityConfigs = [
  { prefix: 'SY-TY', baseX: -55, baseZ: 40, areaName: '太阳宫社区' },
  { prefix: 'SY-WDK', baseX: 45, baseZ: 45, areaName: '望京社区' },
];
communityConfigs.forEach((cfg, ci) => {
  const startIdx = 12 + 14 + ci * 5;
  for (let i = 0; i < 5; i++) {
    const idx = startIdx + i;
    const priceLevel = (Math.floor(Math.random() * 4) + 1) as 1 | 2 | 3 | 4 | 5;
    const basePrice = 2000 + Math.floor(Math.random() * 6000);
    mockBillboards.push({
      id: `bb-cm-${idx}`,
      code: `${cfg.prefix}-${String(i + 1).padStart(3, '0')}`,
      name: `${cfg.areaName}公告栏-${i + 1}`,
      size: {
        width: 2.5 + Math.random() * 2.5,
        height: 1.5 + Math.random() * 2,
      },
      area: 'community',
      position: {
        x: cfg.baseX + (i % 3) * 10 - 10 + (Math.random() - 0.5) * 2,
        y: 2 + Math.random() * 2,
        z: cfg.baseZ + Math.floor(i / 3) * 12 + (Math.random() - 0.5) * 2,
      },
      rotation: { x: 0, y: (Math.random() - 0.5) * 0.8, z: 0 },
      lat: 39.9042 + Math.random() * 0.02,
      lng: 116.4074 + Math.random() * 0.02,
      operatorId: 'op3',
      operatorName: operatorNames[2 % operatorNames.length],
      status: Math.random() > 0.05 ? 'online' : 'offline',
      currentContentId: `c-${idx}`,
      currentContentTitle: contentTitles[idx % contentTitles.length],
      currentContentThumbnail: `https://picsum.photos/seed/ad${idx}/200/100`,
      dailyPlayCount: 30 + Math.floor(Math.random() * 100),
      realtimePedestrians: 50 + Math.floor(Math.random() * 500),
      basePrice,
      currentPrice: Math.floor(basePrice * (1 + (priceLevel - 3) * 0.25)),
      priceLevel,
      lastMaintenance: randomDate(-120, -10),
    });
  }
});

const centerIdx = 12 + 14 + 10;
const centerBillboard: Billboard = {
  id: 'bb-center-0',
  code: 'SY-JGZX-001',
  name: '监管中心主大屏',
  size: { width: 16, height: 9 },
  area: 'center',
  position: { x: 0, y: 12, z: 30 },
  rotation: { x: 0, y: 0, z: 0 },
  lat: 39.9042,
  lng: 116.4074,
  operatorId: 'op1',
  operatorName: operatorNames[0],
  status: 'online',
  currentContentId: 'c-center',
  currentContentTitle: '城市智慧监管平台',
  currentContentThumbnail: 'https://picsum.photos/seed/center/400/225',
  dailyPlayCount: 1440,
  realtimePedestrians: 80,
  basePrice: 30000,
  currentPrice: 30000,
  priceLevel: 5,
  lastMaintenance: randomDate(-30),
};
mockBillboards.push(centerBillboard);

export const mockContents: AdvertContent[] = mockBillboards.map((bb, idx) => ({
  id: bb.currentContentId,
  title: bb.currentContentTitle,
  advertiserId: `adv-${idx % 5}`,
  advertiserName: advertiserNames[idx % advertiserNames.length],
  mediaUrl: bb.currentContentThumbnail,
  mediaType: 'image',
  thumbnail: bb.currentContentThumbnail,
  status: bb.status === 'online' ? 'playing' : (Math.random() > 0.5 ? 'approved_final' : 'pending'),
  submitTime: randomDate(-30, -1),
  assignedSlots: [
    {
      date: new Date().toISOString().slice(0, 10),
      startHour: 8,
      endHour: 22,
      billboardId: bb.id,
    },
  ],
  firstReview: {
    reviewerId: 'u2',
    reviewerName: '李运营',
    reviewTime: randomDate(-25, -1),
    approved: true,
    comments: '内容合规，初审通过',
  },
  finalReview: {
    reviewerId: 'u3',
    reviewerName: '王城管',
    reviewTime: randomDate(-20, -1),
    approved: true,
    comments: '终审通过，准予播放',
  },
}));

for (let i = 0; i < 8; i++) {
  mockContents.push({
    id: `pending-${i}`,
    title: `待审素材-${i + 1}`,
    advertiserId: `adv-${i % 5}`,
    advertiserName: advertiserNames[i % advertiserNames.length],
    mediaUrl: `https://picsum.photos/seed/pending${i}/800/450`,
    mediaType: 'image',
    thumbnail: `https://picsum.photos/seed/pending${i}/200/100`,
    status: i < 3 ? 'pending' : 'approved_first',
    submitTime: randomDate(-2, 0),
    assignedSlots: [],
  });
}

for (let i = 0; i < 3; i++) {
  mockContents.push({
    id: `rejected-${i}`,
    title: `被退回素材-${i + 1}`,
    advertiserId: `adv-${i % 5}`,
    advertiserName: advertiserNames[i % advertiserNames.length],
    mediaUrl: `https://picsum.photos/seed/rejected${i}/800/450`,
    mediaType: 'image',
    thumbnail: `https://picsum.photos/seed/rejected${i}/200/100`,
    status: 'rejected',
    submitTime: randomDate(-5, -1),
    assignedSlots: [],
    firstReview: i === 0 ? {
      reviewerId: 'u2',
      reviewerName: '李运营',
      reviewTime: randomDate(-4, -1),
      approved: false,
      comments: '素材清晰度不足，建议重新上传高清版本',
    } : undefined,
    finalReview: i > 0 ? {
      reviewerId: 'u3',
      reviewerName: '王城管',
      reviewTime: randomDate(-3, -1),
      approved: false,
      comments: i === 1 ? '内容涉及违规宣传用语，请修改后重新提交' : '画面中标识信息不完整，缺少审批文号',
    } : undefined,
  });
}

export const mockContracts: Contract[] = mockBillboards.map((bb, idx) => {
  const isExpiring = Math.random() < 0.3;
  const isExpired = Math.random() < 0.1;
  let startDate: Date;
  let endDate: Date;
  
  if (isExpired) {
    startDate = randomDate(-400, -370);
    endDate = randomDate(-40, -5);
  } else if (isExpiring) {
    startDate = randomDate(-330, -300);
    endDate = randomDate(5, 30);
  } else {
    startDate = randomDate(-200, -100);
    endDate = randomDate(100, 250);
  }
  
  return {
    id: `ct-${idx}`,
    billboardId: bb.id,
    billboardName: bb.name,
    advertiserId: `adv-${idx % 5}`,
    advertiserName: advertiserNames[idx % advertiserNames.length],
    operatorId: bb.operatorId,
    amount: bb.currentPrice * 365 + Math.floor(Math.random() * 500000),
    startDate,
    endDate,
    status: isExpired ? 'expired' : (isExpiring ? 'renew_pending' : 'active'),
    autoStopOnExpire: true,
    reminderSent: isExpiring,
  };
});

export const mockWorkOrders: WorkOrder[] = [
  {
    id: 'wo-1',
    type: 'repair',
    title: 'LED屏显示异常',
    description: '广告牌左侧区域出现黑屏，疑似电源模块故障',
    priority: 'high',
    status: 'assigned',
    billboardId: mockBillboards[2].id,
    billboardName: mockBillboards[2].name,
    assigneeId: 'tech-1',
    assigneeName: '赵维修',
    assigneeLocation: { lat: 39.905, lng: 116.408 },
    createdTime: randomDate(-0.1),
    assignedTime: randomDate(-0.05),
  },
  {
    id: 'wo-2',
    type: 'rectify',
    title: '无人机巡检画面不完整',
    description: '巡检发现右下角约15%区域画面撕裂，需现场调试',
    priority: 'medium',
    status: 'processing',
    billboardId: mockBillboards[18].id,
    billboardName: mockBillboards[18].name,
    assigneeId: 'tech-2',
    assigneeName: '钱工程',
    createdTime: randomDate(-1),
    assignedTime: randomDate(-0.8),
    droneReport: {
      id: 'drone-1',
      billboardId: mockBillboards[18].id,
      flightTime: randomDate(-1.1),
      imageIntegrity: 85,
      issues: ['画面右下角区域撕裂', '边框轻微变形'],
      photos: [
        `https://picsum.photos/seed/drone1a/600/400`,
        `https://picsum.photos/seed/drone1b/600/400`,
      ],
    },
  },
  {
    id: 'wo-3',
    type: 'repair',
    title: '电源系统告警',
    description: '电压不稳，系统检测到自动重启',
    priority: 'urgent',
    status: 'created',
    billboardId: mockBillboards[7].id,
    billboardName: mockBillboards[7].name,
    createdTime: randomDate(-0.01),
  },
  {
    id: 'wo-4',
    type: 'repair',
    title: '网络连接中断',
    description: '远程监控显示设备离线超过1小时',
    priority: 'high',
    status: 'completed',
    billboardId: mockBillboards[25].id,
    billboardName: mockBillboards[25].name,
    assigneeId: 'tech-1',
    assigneeName: '赵维修',
    createdTime: randomDate(-3),
    assignedTime: randomDate(-2.9),
    completedTime: randomDate(-2),
  },
  {
    id: 'wo-5',
    type: 'rectify',
    title: '外观清洁整改',
    description: '表面灰尘较多，影响显示效果',
    priority: 'low',
    status: 'assigned',
    billboardId: mockBillboards[30].id,
    billboardName: mockBillboards[30].name,
    assigneeId: 'tech-3',
    assigneeName: '孙师傅',
    createdTime: randomDate(-2),
    assignedTime: randomDate(-1.5),
  },
];

export const mockPlayStats: PlayStats[] = mockBillboards.slice(0, 15).map((bb) => {
  const hourlyPlays = Array.from({ length: 24 }, (_, h) => {
    if (h < 6 || h > 23) return Math.floor(Math.random() * 10);
    if (h >= 11 && h <= 14) return Math.floor(8 + Math.random() * 12);
    if (h >= 18 && h <= 21) return Math.floor(10 + Math.random() * 15);
    return Math.floor(4 + Math.random() * 8);
  });
  const hourlyPedestrians = Array.from({ length: 24 }, (_, h) => {
    if (h < 6) return Math.floor(10 + Math.random() * 50);
    if (h >= 7 && h <= 9) return Math.floor(800 + Math.random() * 1500);
    if (h >= 11 && h <= 13) return Math.floor(600 + Math.random() * 1000);
    if (h >= 17 && h <= 19) return Math.floor(900 + Math.random() * 1800);
    if (h >= 20 && h <= 22) return Math.floor(400 + Math.random() * 800);
    return Math.floor(100 + Math.random() * 400);
  });
  const totalDuration = hourlyPlays.reduce((a, b) => a + b, 0) * 15;
  return {
    billboardId: bb.id,
    date: new Date().toISOString().slice(0, 10),
    hourlyPlays,
    hourlyPedestrians,
    totalDuration,
    estimatedViews: hourlyPedestrians.reduce((a, b) => a + b, 0) * 3,
    revenue: Math.floor(bb.currentPrice * (hourlyPlays.filter(p => p > 0).length / 12)),
    faultCount: Math.random() > 0.9 ? 1 : 0,
  };
});

export const mockLogs: OperationLog[] = Array.from({ length: 30 }, (_, i) => ({
  id: `log-${i}`,
  userId: mockUsers[i % 3].id,
  userName: mockUsers[i % 3].name,
  userRole: mockUsers[i % 3].role,
  action: [
    '登录系统', '审批素材', '查看广告牌', '创建工单',
    '导出报表', '修改配置', '处理预警', '分配时段',
  ][Math.floor(Math.random() * 8)],
  targetType: ['content', 'billboard', 'workorder', 'system'][Math.floor(Math.random() * 4)],
  targetId: mockBillboards[i % mockBillboards.length].id,
  details: '操作完成',
  ip: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
  timestamp: randomDate(-7),
  facialVerified: Math.random() > 0.2,
})).sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

export const mockHeatmapPoints: HeatmapPoint[] = [];
for (let x = -90; x <= 90; x += 3) {
  for (let z = -60; z <= 80; z += 3) {
    const dToCommercial1 = Math.sqrt((x + 50) ** 2 + (z + 30) ** 2);
    const dToCommercial2 = Math.sqrt((x + 30) ** 2 + (z + 20) ** 2);
    const dToMainRoad1 = Math.abs(z);
    const dToMainRoad2 = Math.abs(x - 40);
    const dToCenter = Math.sqrt((x - 0) ** 2 + (z - 20) ** 2);
    const dToCommunity1 = Math.sqrt((x + 50) ** 2 + (z - 40) ** 2);
    const dToCommunity2 = Math.sqrt((x - 50) ** 2 + (z - 50) ** 2);
    
    const intensity = Math.max(
      0, 1 - dToCommercial1 / 50,
      0, 1 - dToCommercial2 / 40,
      0, (1 - dToMainRoad1 / 30) * 0.8,
      0, (1 - dToMainRoad2 / 35) * 0.7,
      0, 1 - dToCenter / 45,
      0, (1 - dToCommunity1 / 35) * 0.6,
      0, (1 - dToCommunity2 / 35) * 0.55,
    );
    
    if (intensity > 0.05) {
      const noise = (Math.random() - 0.5) * 0.15;
      const finalIntensity = Math.max(0, Math.min(1, intensity + noise));
      mockHeatmapPoints.push({
        x,
        z,
        intensity: finalIntensity,
        pedestrianCount: Math.floor(finalIntensity * 3000),
      });
    }
  }
}
