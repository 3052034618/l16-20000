export type UserRole = 'advertiser' | 'operator' | 'regulator';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  avatar?: string;
  lastLogin: Date;
  permissions: string[];
}

export type BillboardStatus = 'online' | 'offline' | 'fault' | 'maintenance';
export type BillboardArea = 'commercial' | 'mainroad' | 'community' | 'center';

export interface Billboard {
  id: string;
  code: string;
  name: string;
  size: { width: number; height: number };
  area: BillboardArea;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  lat: number;
  lng: number;
  operatorId: string;
  operatorName: string;
  status: BillboardStatus;
  currentContentId: string;
  currentContentTitle: string;
  currentContentThumbnail: string;
  dailyPlayCount: number;
  realtimePedestrians: number;
  basePrice: number;
  currentPrice: number;
  priceLevel: 1 | 2 | 3 | 4 | 5;
  contractId?: string;
  lastMaintenance: Date;
}

export type ContentStatus =
  | 'pending'
  | 'approved_first'
  | 'approved_final'
  | 'rejected'
  | 'playing'
  | 'removed';

export interface AdvertContent {
  id: string;
  title: string;
  advertiserId: string;
  advertiserName: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  thumbnail: string;
  status: ContentStatus;
  submitTime: Date;
  firstReview?: ReviewRecord;
  finalReview?: ReviewRecord;
  assignedSlots: TimeSlot[];
  violationRecord?: ViolationRecord;
}

export interface ReviewRecord {
  reviewerId: string;
  reviewerName: string;
  reviewTime: Date;
  approved: boolean;
  comments: string;
}

export interface TimeSlot {
  date: string;
  startHour: number;
  endHour: number;
  billboardId: string;
}

export interface ViolationRecord {
  id: string;
  contentId: string;
  type: 'illegal_content' | 'unauthorized' | 'other';
  description: string;
  detectTime: Date;
  removed: boolean;
  handlerId?: string;
}

export type WorkOrderType = 'repair' | 'rectify';
export type WorkOrderStatus =
  | 'created'
  | 'assigned'
  | 'processing'
  | 'completed'
  | 'cancelled';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';

export interface WorkOrder {
  id: string;
  type: WorkOrderType;
  title: string;
  description: string;
  priority: Priority;
  status: WorkOrderStatus;
  billboardId: string;
  billboardName: string;
  assigneeId?: string;
  assigneeName?: string;
  assigneeLocation?: { lat: number; lng: number };
  createdTime: Date;
  assignedTime?: Date;
  completedTime?: Date;
  inspectionImages?: string[];
  droneReport?: DroneInspectionReport;
}

export interface DroneInspectionReport {
  id: string;
  billboardId: string;
  flightTime: Date;
  imageIntegrity: number;
  issues: string[];
  photos: string[];
}

export type ContractStatus =
  | 'active'
  | 'renew_pending'
  | 'expired'
  | 'terminated';

export interface Contract {
  id: string;
  billboardId: string;
  billboardName: string;
  advertiserId: string;
  advertiserName: string;
  operatorId: string;
  amount: number;
  startDate: Date;
  endDate: Date;
  status: ContractStatus;
  autoStopOnExpire: boolean;
  reminderSent: boolean;
  documentUrl?: string;
}

export interface OperationLog {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string;
  targetType: string;
  targetId?: string;
  details: string;
  ip: string;
  timestamp: Date;
  facialVerified: boolean;
}

export interface PlayStats {
  billboardId: string;
  date: string;
  hourlyPlays: number[];
  hourlyPedestrians: number[];
  totalDuration: number;
  estimatedViews: number;
  revenue: number;
  faultCount: number;
}

export interface HeatmapPoint {
  x: number;
  z: number;
  intensity: number;
  pedestrianCount: number;
}

export type SceneView =
  | 'overview'
  | 'commercial'
  | 'mainroad'
  | 'community'
  | 'center';
