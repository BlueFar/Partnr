import { 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  getDocs,
  Timestamp,
  startAfter,
  DocumentSnapshot
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { AdminAuditLog, AdminAction } from '../types/admin';

const ADMIN_AUDIT_COLLECTION = 'admin_audit_logs';

export class AdminAuditService {
  /**
   * Log an admin action with full audit trail
   */
  static async logAction(
    targetUserId: string,
    targetUserEmail: string,
    action: AdminAction,
    success: boolean = true,
    errorMessage?: string
  ): Promise<string> {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error('Admin user not authenticated');
      }

      const auditLog: Omit<AdminAuditLog, 'id' | 'timestamp'> = {
        adminUserId: currentUser.uid,
        adminEmail: currentUser.email || 'unknown',
        targetUserId,
        targetUserEmail,
        action: action.action as any,
        oldValue: action.oldValue,
        newValue: action.newValue,
        reason: action.reason,
        metadata: {
          ...action.metadata,
          ipAddress: await this.getClientIP(),
          userAgent: navigator.userAgent,
          timestamp: new Date().toISOString()
        },
        success,
        errorMessage
      };

      const auditRef = collection(db, ADMIN_AUDIT_COLLECTION);
      const docRef = await addDoc(auditRef, {
        ...auditLog,
        timestamp: Timestamp.now()
      });

      console.log('Admin action logged:', {
        auditId: docRef.id,
        action: action.action,
        targetUser: targetUserEmail,
        admin: currentUser.email
      });

      return docRef.id;
    } catch (error) {
      console.error('Error logging admin action:', error);
      throw new Error('Failed to log admin action');
    }
  }

  /**
   * Log subscription status update specifically
   */
  static async logSubscriptionStatusUpdate(
    targetUserId: string,
    targetUserEmail: string,
    oldStatus: string,
    newStatus: string,
    reason?: string,
    subscriptionId?: string
  ): Promise<string> {
    const action: AdminAction = {
      userId: targetUserId,
      action: 'subscription_status_update',
      oldValue: oldStatus,
      newValue: newStatus,
      reason,
      metadata: {
        previousStatus: oldStatus,
        newStatus,
        subscriptionId,
        changeType: 'manual_override'
      }
    };

    return this.logAction(targetUserId, targetUserEmail, action);
  }

  /**
   * Log plan assignment
   */
  static async logPlanAssignment(
    targetUserId: string,
    targetUserEmail: string,
    planId: string,
    oldPlanId?: string,
    reason?: string
  ): Promise<string> {
    const action: AdminAction = {
      userId: targetUserId,
      action: 'plan_assignment',
      oldValue: oldPlanId,
      newValue: planId,
      reason,
      metadata: {
        planId,
        oldPlanId,
        assignmentType: 'manual'
      }
    };

    return this.logAction(targetUserId, targetUserEmail, action);
  }

  /**
   * Get audit logs for a specific user
   */
  static async getUserAuditLogs(
    userId: string, 
    limitCount: number = 50,
    startAfterDoc?: DocumentSnapshot
  ): Promise<{ logs: AdminAuditLog[], hasMore: boolean, lastDoc?: DocumentSnapshot }> {
    try {
      const auditRef = collection(db, ADMIN_AUDIT_COLLECTION);
      let q = query(
        auditRef,
        where('targetUserId', '==', userId),
        orderBy('timestamp', 'desc'),
        limit(limitCount + 1) // Get one extra to check if there are more
      );

      if (startAfterDoc) {
        q = query(q, startAfter(startAfterDoc));
      }

      const snapshot = await getDocs(q);
      const docs = snapshot.docs;
      const hasMore = docs.length > limitCount;
      
      if (hasMore) {
        docs.pop(); // Remove the extra doc
      }

      const logs: AdminAuditLog[] = docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate() || new Date()
      })) as AdminAuditLog[];

      return {
        logs,
        hasMore,
        lastDoc: docs.length > 0 ? docs[docs.length - 1] : undefined
      };
    } catch (error) {
      console.error('Error fetching user audit logs:', error);
      throw new Error('Failed to fetch audit logs');
    }
  }

  /**
   * Get all audit logs (admin view)
   */
  static async getAllAuditLogs(
    limitCount: number = 100,
    startAfterDoc?: DocumentSnapshot
  ): Promise<{ logs: AdminAuditLog[], hasMore: boolean, lastDoc?: DocumentSnapshot }> {
    try {
      const auditRef = collection(db, ADMIN_AUDIT_COLLECTION);
      let q = query(
        auditRef,
        orderBy('timestamp', 'desc'),
        limit(limitCount + 1)
      );

      if (startAfterDoc) {
        q = query(q, startAfter(startAfterDoc));
      }

      const snapshot = await getDocs(q);
      const docs = snapshot.docs;
      const hasMore = docs.length > limitCount;
      
      if (hasMore) {
        docs.pop();
      }

      const logs: AdminAuditLog[] = docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate() || new Date()
      })) as AdminAuditLog[];

      return {
        logs,
        hasMore,
        lastDoc: docs.length > 0 ? docs[docs.length - 1] : undefined
      };
    } catch (error) {
      console.error('Error fetching all audit logs:', error);
      throw new Error('Failed to fetch audit logs');
    }
  }

  /**
   * Get audit logs by admin user
   */
  static async getAdminAuditLogs(
    adminUserId: string,
    limitCount: number = 50
  ): Promise<AdminAuditLog[]> {
    try {
      const auditRef = collection(db, ADMIN_AUDIT_COLLECTION);
      const q = query(
        auditRef,
        where('adminUserId', '==', adminUserId),
        orderBy('timestamp', 'desc'),
        limit(limitCount)
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate() || new Date()
      })) as AdminAuditLog[];
    } catch (error) {
      console.error('Error fetching admin audit logs:', error);
      throw new Error('Failed to fetch admin audit logs');
    }
  }

  /**
   * Get audit logs by action type
   */
  static async getAuditLogsByAction(
    action: string,
    limitCount: number = 50
  ): Promise<AdminAuditLog[]> {
    try {
      const auditRef = collection(db, ADMIN_AUDIT_COLLECTION);
      const q = query(
        auditRef,
        where('action', '==', action),
        orderBy('timestamp', 'desc'),
        limit(limitCount)
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate() || new Date()
      })) as AdminAuditLog[];
    } catch (error) {
      console.error('Error fetching audit logs by action:', error);
      throw new Error('Failed to fetch audit logs');
    }
  }

  /**
   * Get client IP (simplified - in production use a proper service)
   */
  private static async getClientIP(): Promise<string> {
    try {
      // In a real application, you'd get this from your server or a service
      // For demo purposes, we'll return a placeholder
      return 'client-ip-placeholder';
    } catch {
      return 'unknown';
    }
  }

  /**
   * Format action for display
   */
  static formatAction(action: string): string {
    switch (action) {
      case 'subscription_status_update':
        return 'Subscription Status Update';
      case 'plan_assignment':
        return 'Plan Assignment';
      case 'manual_override':
        return 'Manual Override';
      case 'account_suspension':
        return 'Account Suspension';
      case 'data_export':
        return 'Data Export';
      default:
        return action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
  }

  /**
   * Export audit logs to CSV
   */
  static async exportAuditLogs(
    startDate?: Date,
    endDate?: Date
  ): Promise<string> {
    try {
      // This is a simplified implementation
      // In production, you'd want to implement proper CSV export with streaming for large datasets
      
      const { logs } = await this.getAllAuditLogs(1000); // Limit for demo
      
      const csvHeaders = [
        'Timestamp',
        'Admin Email',
        'Target User Email',
        'Action',
        'Old Value',
        'New Value',
        'Reason',
        'Success',
        'IP Address'
      ];

      const csvRows = logs
        .filter(log => {
          if (startDate && log.timestamp < startDate) return false;
          if (endDate && log.timestamp > endDate) return false;
          return true;
        })
        .map(log => [
          log.timestamp.toISOString(),
          log.adminEmail,
          log.targetUserEmail,
          this.formatAction(log.action),
          JSON.stringify(log.oldValue || ''),
          JSON.stringify(log.newValue || ''),
          log.reason || '',
          log.success ? 'Yes' : 'No',
          log.metadata?.ipAddress || 'Unknown'
        ]);

      const csvContent = [csvHeaders, ...csvRows]
        .map(row => row.map(field => `"${field}"`).join(','))
        .join('\n');

      return csvContent;
    } catch (error) {
      console.error('Error exporting audit logs:', error);
      throw new Error('Failed to export audit logs');
    }
  }
}