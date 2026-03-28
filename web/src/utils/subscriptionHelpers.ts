import { SubscriptionStatus, UserSubscription, SubscriptionPlan, SubscriptionFeatureAccess } from '../types/subscription';

export class SubscriptionHelpers {
  /**
   * Determines if a subscription is currently active
   */
  static isSubscriptionActive(subscription: UserSubscription | null): boolean {
    if (!subscription) return false;
    
    const now = new Date();
    
    switch (subscription.status) {
      case 'active':
        return subscription.currentPeriodEnd > now;
      case 'trial':
        return subscription.trialEnd ? subscription.trialEnd > now : false;
      default:
        return false;
    }
  }

  /**
   * Determines if a subscription is in trial period
   */
  static isInTrial(subscription: UserSubscription | null): boolean {
    if (!subscription || subscription.status !== 'trial') return false;
    
    const now = new Date();
    return subscription.trialEnd ? subscription.trialEnd > now : false;
  }

  /**
   * Gets the effective subscription status considering dates
   */
  static getEffectiveStatus(subscription: UserSubscription | null): SubscriptionStatus {
    if (!subscription) return 'expired';
    
    const now = new Date();
    
    switch (subscription.status) {
      case 'trial':
        if (subscription.trialEnd && subscription.trialEnd <= now) {
          return 'expired';
        }
        return 'trial';
      
      case 'active':
        if (subscription.currentPeriodEnd <= now) {
          return 'expired';
        }
        return 'active';
      
      default:
        return subscription.status;
    }
  }

  /**
   * Gets days remaining in current period
   */
  static getDaysRemaining(subscription: UserSubscription | null): number | null {
    if (!subscription) return null;
    
    const now = new Date();
    let endDate: Date;
    
    if (subscription.status === 'trial' && subscription.trialEnd) {
      endDate = subscription.trialEnd;
    } else {
      endDate = subscription.currentPeriodEnd;
    }
    
    const diffTime = endDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays > 0 ? diffDays : 0;
  }

  /**
   * Determines feature access based on plan and subscription status
   */
  static getFeatureAccess(
    plan: SubscriptionPlan | null,
    subscription: UserSubscription | null
  ): SubscriptionFeatureAccess {
    // Default restricted access
    const defaultAccess: SubscriptionFeatureAccess = {
      maxUsers: 1,
      maxProjects: 1,
      storageLimit: 1, // 1GB
      supportLevel: 'basic',
      features: []
    };

    if (!plan || !this.isSubscriptionActive(subscription)) {
      return defaultAccess;
    }

    return {
      maxUsers: plan.maxUsers || -1,
      maxProjects: plan.maxProjects || -1,
      storageLimit: plan.storageLimit || 10,
      supportLevel: plan.supportLevel,
      features: plan.features
    };
  }

  /**
   * Checks if user has access to a specific feature
   */
  static hasFeatureAccess(
    featureName: string,
    plan: SubscriptionPlan | null,
    subscription: UserSubscription | null
  ): boolean {
    if (!this.isSubscriptionActive(subscription) || !plan) {
      return false;
    }

    return plan.features.includes(featureName);
  }

  /**
   * Checks if user can create more projects
   */
  static canCreateProject(
    currentProjectCount: number,
    plan: SubscriptionPlan | null,
    subscription: UserSubscription | null
  ): boolean {
    const access = this.getFeatureAccess(plan, subscription);
    
    if (access.maxProjects === -1) return true; // unlimited
    return currentProjectCount < access.maxProjects;
  }

  /**
   * Checks if user can add more team members
   */
  static canAddUser(
    currentUserCount: number,
    plan: SubscriptionPlan | null,
    subscription: UserSubscription | null
  ): boolean {
    const access = this.getFeatureAccess(plan, subscription);
    
    if (access.maxUsers === -1) return true; // unlimited
    return currentUserCount < access.maxUsers;
  }

  /**
   * Checks if user can use more storage
   */
  static canUseStorage(
    currentStorageUsedGB: number,
    plan: SubscriptionPlan | null,
    subscription: UserSubscription | null
  ): boolean {
    const access = this.getFeatureAccess(plan, subscription);
    return currentStorageUsedGB < access.storageLimit;
  }

  /**
   * Gets storage usage percentage
   */
  static getStorageUsagePercentage(
    currentStorageUsedGB: number,
    plan: SubscriptionPlan | null,
    subscription: UserSubscription | null
  ): number {
    const access = this.getFeatureAccess(plan, subscription);
    return Math.min((currentStorageUsedGB / access.storageLimit) * 100, 100);
  }

  /**
   * Formats subscription status for display
   */
  static formatStatus(status: SubscriptionStatus): string {
    switch (status) {
      case 'active':
        return 'Active';
      case 'trial':
        return 'Free Trial';
      case 'expired':
        return 'Expired';
      case 'cancelled':
        return 'Cancelled';
      case 'past_due':
        return 'Payment Due';
      default:
        return 'Unknown';
    }
  }

  /**
   * Gets the next billing date
   */
  static getNextBillingDate(subscription: UserSubscription | null): Date | null {
    if (!subscription) return null;
    
    if (subscription.status === 'trial' && subscription.trialEnd) {
      return subscription.trialEnd;
    }
    
    return subscription.currentPeriodEnd;
  }

  /**
   * Calculates annual savings percentage
   */
  static getAnnualSavings(monthlyPrice: number, annualPrice: number): number {
    if (monthlyPrice === 0) return 0;
    
    const annualPriceMonthly = monthlyPrice * 12;
    const savings = ((annualPriceMonthly - annualPrice) / annualPriceMonthly) * 100;
    
    return Math.round(savings);
  }

  /**
   * Determines if subscription needs attention (expiring soon, payment due, etc.)
   */
  static needsAttention(subscription: UserSubscription | null): {
    needsAttention: boolean;
    reason: string;
    urgency: 'low' | 'medium' | 'high';
  } {
    if (!subscription) {
      return {
        needsAttention: true,
        reason: 'No active subscription',
        urgency: 'medium'
      };
    }

    const daysRemaining = this.getDaysRemaining(subscription);
    
    if (subscription.status === 'past_due') {
      return {
        needsAttention: true,
        reason: 'Payment overdue',
        urgency: 'high'
      };
    }

    if (subscription.status === 'expired') {
      return {
        needsAttention: true,
        reason: 'Subscription expired',
        urgency: 'high'
      };
    }

    if (daysRemaining && daysRemaining <= 3) {
      return {
        needsAttention: true,
        reason: `${subscription.status === 'trial' ? 'Trial' : 'Subscription'} expires in ${daysRemaining} days`,
        urgency: 'high'
      };
    }

    if (daysRemaining && daysRemaining <= 7) {
      return {
        needsAttention: true,
        reason: `${subscription.status === 'trial' ? 'Trial' : 'Subscription'} expires in ${daysRemaining} days`,
        urgency: 'medium'
      };
    }

    return {
      needsAttention: false,
      reason: '',
      urgency: 'low'
    };
  }
}