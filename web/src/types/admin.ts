export interface AdminAuditLog {
  id: string;
  adminUserId: string;
  adminEmail: string;
  targetUserId: string;
  targetUserEmail: string;
  action: 'subscription_status_update' | 'plan_assignment' | 'manual_override' | 'account_suspension' | 'data_export';
  oldValue?: any;
  newValue?: any;
  reason?: string;
  metadata?: {
    ipAddress?: string;
    userAgent?: string;
    previousStatus?: string;
    newStatus?: string;
    planId?: string;
    subscriptionId?: string;
    [key: string]: any;
  };
  timestamp: Date;
  success: boolean;
  errorMessage?: string;
}

export interface AdminAction {
  userId: string;
  action: string;
  oldValue?: any;
  newValue?: any;
  reason?: string;
  metadata?: any;
}

export interface AdminUser {
  id: string;
  email: string;
  displayName?: string;
  role: 'super_admin' | 'admin' | 'support';
  permissions: AdminPermission[];
  createdAt: Date;
  lastLoginAt?: Date;
  active: boolean;
}

export interface AdminPermission {
  resource: 'users' | 'subscriptions' | 'billing' | 'support' | 'analytics' | 'system';
  actions: ('read' | 'write' | 'delete' | 'admin')[];
}

export interface AdminDashboardStats {
  totalUsers: number;
  activeSubscriptions: number;
  trialUsers: number;
  expiredSubscriptions: number;
  monthlyRevenue: number;
  churnRate: number;
  conversionRate: number;
}