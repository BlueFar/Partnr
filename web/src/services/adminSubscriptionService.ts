import { UserService } from './userService';
import { UserSubscriptionService } from './subscriptionService';
import { AdminAuditService } from './adminAuditService';
import { SubscriptionStatus, UserSubscription } from '../types/subscription';
import { UserProfile } from '../types/user';

export class AdminSubscriptionService {
  /**
   * Update user subscription status with audit logging
   */
  static async updateUserSubscriptionStatus(
    userId: string,
    newStatus: SubscriptionStatus,
    reason?: string,
    subscriptionId?: string
  ): Promise<void> {
    try {
      // Get current user data for audit logging
      const userProfile = await UserService.getUserProfile(userId);
      if (!userProfile) {
        throw new Error('User not found');
      }

      const oldStatus = userProfile.subscription_status;

      // Update the subscription status
      await UserService.updateSubscriptionStatus(userId, newStatus, subscriptionId);

      // Log the action
      await AdminAuditService.logSubscriptionStatusUpdate(
        userId,
        userProfile.email,
        oldStatus,
        newStatus,
        reason,
        subscriptionId
      );

      console.log(`Admin updated subscription status for ${userProfile.email}: ${oldStatus} -> ${newStatus}`);
    } catch (error) {
      console.error('Error updating user subscription status:', error);
      
      // Log the failed action
      try {
        const userProfile = await UserService.getUserProfile(userId);
        if (userProfile) {
          await AdminAuditService.logAction(
            userId,
            userProfile.email,
            {
              userId,
              action: 'subscription_status_update',
              newValue: newStatus,
              reason,
              metadata: { subscriptionId }
            },
            false,
            error instanceof Error ? error.message : 'Unknown error'
          );
        }
      } catch (auditError) {
        console.error('Failed to log audit entry for failed action:', auditError);
      }

      throw error;
    }
  }

  /**
   * Assign a subscription plan to a user
   */
  static async assignPlanToUser(
    userId: string,
    planId: string,
    billingCycle: 'monthly' | 'annual',
    reason?: string,
    customEndDate?: Date
  ): Promise<string> {
    try {
      // Get current user data
      const userProfile = await UserService.getUserProfile(userId);
      if (!userProfile) {
        throw new Error('User not found');
      }

      // Get current subscription if exists
      const currentSubscription = await UserSubscriptionService.getUserSubscription(userId);
      const oldPlanId = currentSubscription?.planId;

      // Calculate period dates
      const now = new Date();
      const periodEnd = customEndDate || this.calculatePeriodEnd(now, billingCycle);

      // Create new subscription
      const subscriptionData: Omit<UserSubscription, 'id' | 'createdAt' | 'updatedAt'> = {
        userId,
        planId,
        status: 'active',
        billingCycle,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false
      };

      let subscriptionId: string;

      if (currentSubscription) {
        // Update existing subscription
        await UserSubscriptionService.updateUserSubscription(currentSubscription.id, subscriptionData);
        subscriptionId = currentSubscription.id;
      } else {
        // Create new subscription
        subscriptionId = await UserSubscriptionService.createUserSubscription(subscriptionData);
      }

      // Update user subscription status
      await UserService.updateSubscriptionStatus(userId, 'active', subscriptionId);

      // Log the action
      await AdminAuditService.logPlanAssignment(
        userId,
        userProfile.email,
        planId,
        oldPlanId,
        reason
      );

      console.log(`Admin assigned plan ${planId} to user ${userProfile.email}`);
      
      return subscriptionId;
    } catch (error) {
      console.error('Error assigning plan to user:', error);
      
      // Log the failed action
      try {
        const userProfile = await UserService.getUserProfile(userId);
        if (userProfile) {
          await AdminAuditService.logAction(
            userId,
            userProfile.email,
            {
              userId,
              action: 'plan_assignment',
              newValue: planId,
              reason,
              metadata: { billingCycle, customEndDate }
            },
            false,
            error instanceof Error ? error.message : 'Unknown error'
          );
        }
      } catch (auditError) {
        console.error('Failed to log audit entry for failed plan assignment:', auditError);
      }

      throw error;
    }
  }

  /**
   * Cancel user subscription
   */
  static async cancelUserSubscription(
    userId: string,
    immediate: boolean = false,
    reason?: string
  ): Promise<void> {
    try {
      const userProfile = await UserService.getUserProfile(userId);
      if (!userProfile) {
        throw new Error('User not found');
      }

      const subscription = await UserSubscriptionService.getUserSubscription(userId);
      if (!subscription) {
        throw new Error('No active subscription found');
      }

      const oldStatus = subscription.status;

      if (immediate) {
        // Cancel immediately
        await UserSubscriptionService.updateUserSubscription(subscription.id, {
          status: 'cancelled',
          cancelledAt: new Date(),
          cancelAtPeriodEnd: false
        });
        await UserService.updateSubscriptionStatus(userId, 'cancelled', subscription.id);
      } else {
        // Cancel at period end
        await UserSubscriptionService.updateUserSubscription(subscription.id, {
          cancelAtPeriodEnd: true
        });
      }

      // Log the action
      await AdminAuditService.logAction(
        userId,
        userProfile.email,
        {
          userId,
          action: 'manual_override',
          oldValue: oldStatus,
          newValue: immediate ? 'cancelled' : 'cancel_at_period_end',
          reason,
          metadata: {
            subscriptionId: subscription.id,
            immediate,
            originalPeriodEnd: subscription.currentPeriodEnd.toISOString()
          }
        }
      );

      console.log(`Admin cancelled subscription for ${userProfile.email} (immediate: ${immediate})`);
    } catch (error) {
      console.error('Error cancelling user subscription:', error);
      throw error;
    }
  }

  /**
   * Extend user subscription
   */
  static async extendUserSubscription(
    userId: string,
    extensionDays: number,
    reason?: string
  ): Promise<void> {
    try {
      const userProfile = await UserService.getUserProfile(userId);
      if (!userProfile) {
        throw new Error('User not found');
      }

      const subscription = await UserSubscriptionService.getUserSubscription(userId);
      if (!subscription) {
        throw new Error('No active subscription found');
      }

      const oldEndDate = subscription.currentPeriodEnd;
      const newEndDate = new Date(oldEndDate.getTime() + (extensionDays * 24 * 60 * 60 * 1000));

      await UserSubscriptionService.updateUserSubscription(subscription.id, {
        currentPeriodEnd: newEndDate
      });

      // Log the action
      await AdminAuditService.logAction(
        userId,
        userProfile.email,
        {
          userId,
          action: 'manual_override',
          oldValue: oldEndDate.toISOString(),
          newValue: newEndDate.toISOString(),
          reason,
          metadata: {
            subscriptionId: subscription.id,
            extensionDays,
            actionType: 'extend_subscription'
          }
        }
      );

      console.log(`Admin extended subscription for ${userProfile.email} by ${extensionDays} days`);
    } catch (error) {
      console.error('Error extending user subscription:', error);
      throw error;
    }
  }

  /**
   * Get subscription statistics for admin dashboard
   */
  static async getSubscriptionStats(): Promise<{
    totalUsers: number;
    activeSubscriptions: number;
    trialUsers: number;
    expiredSubscriptions: number;
    cancelledSubscriptions: number;
  }> {
    try {
      const [
        activeUsers,
        trialUsers,
        expiredUsers,
        cancelledUsers
      ] = await Promise.all([
        UserService.getUsersBySubscriptionStatus('active'),
        UserService.getUsersBySubscriptionStatus('trial'),
        UserService.getUsersBySubscriptionStatus('expired'),
        UserService.getUsersBySubscriptionStatus('cancelled')
      ]);

      return {
        totalUsers: activeUsers.length + trialUsers.length + expiredUsers.length + cancelledUsers.length,
        activeSubscriptions: activeUsers.length,
        trialUsers: trialUsers.length,
        expiredSubscriptions: expiredUsers.length,
        cancelledSubscriptions: cancelledUsers.length
      };
    } catch (error) {
      console.error('Error fetching subscription stats:', error);
      throw new Error('Failed to fetch subscription statistics');
    }
  }

  /**
   * Calculate period end date based on billing cycle
   */
  private static calculatePeriodEnd(startDate: Date, billingCycle: 'monthly' | 'annual'): Date {
    const endDate = new Date(startDate);
    
    if (billingCycle === 'monthly') {
      endDate.setMonth(endDate.getMonth() + 1);
    } else {
      endDate.setFullYear(endDate.getFullYear() + 1);
    }
    
    return endDate;
  }

  /**
   * Bulk update subscription statuses (for maintenance operations)
   */
  static async bulkUpdateExpiredSubscriptions(): Promise<{
    updated: number;
    errors: number;
  }> {
    try {
      // Get all active and trial subscriptions
      const [activeUsers, trialUsers] = await Promise.all([
        UserService.getUsersBySubscriptionStatus('active'),
        UserService.getUsersBySubscriptionStatus('trial')
      ]);

      const allUsers = [...activeUsers, ...trialUsers];
      const now = new Date();
      let updated = 0;
      let errors = 0;

      for (const user of allUsers) {
        try {
          const subscription = await UserSubscriptionService.getUserSubscription(user.id);
          if (!subscription) continue;

          let shouldExpire = false;
          
          if (subscription.status === 'active' && subscription.currentPeriodEnd <= now) {
            shouldExpire = true;
          } else if (subscription.status === 'trial' && subscription.trialEnd && subscription.trialEnd <= now) {
            shouldExpire = true;
          }

          if (shouldExpire) {
            await this.updateUserSubscriptionStatus(
              user.id,
              'expired',
              'Automated expiration check'
            );
            updated++;
          }
        } catch (error) {
          console.error(`Error updating subscription for user ${user.id}:`, error);
          errors++;
        }
      }

      return { updated, errors };
    } catch (error) {
      console.error('Error in bulk update operation:', error);
      throw new Error('Failed to perform bulk update');
    }
  }
}