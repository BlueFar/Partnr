import { SubscriptionHelpers } from './subscriptionHelpers';
import { UserSubscription, SubscriptionPlan } from '../types/subscription';

const mockSubscription: UserSubscription = {
  id: 'sub-123',
  userId: 'user-123',
  planId: 'professional',
  status: 'active',
  billingCycle: 'monthly',
  currentPeriodStart: new Date('2025-01-01'),
  currentPeriodEnd: new Date('2025-02-01'),
  cancelAtPeriodEnd: false,
  createdAt: new Date('2025-01-01'),
  updatedAt: new Date('2025-01-01')
};

const mockPlan: SubscriptionPlan = {
  id: 'professional',
  name: 'professional',
  displayName: 'Professional',
  description: 'Perfect for growing teams',
  price: {
    monthly: 79,
    annual: 790
  },
  features: ['Advanced analytics', 'API access', 'Custom workflows'],
  popular: true,
  maxUsers: 50,
  maxProjects: -1, // unlimited
  storageLimit: 500,
  supportLevel: 'priority',
  createdAt: new Date(),
  updatedAt: new Date(),
  active: true
};

const mockExpiredSubscription: UserSubscription = {
  ...mockSubscription,
  status: 'expired',
  currentPeriodEnd: new Date('2024-12-01') // past date
};

const mockTrialSubscription: UserSubscription = {
  ...mockSubscription,
  status: 'trial',
  trialStart: new Date('2025-01-01'),
  trialEnd: new Date('2025-01-15')
};

describe('SubscriptionHelpers', () => {
  // Mock current date to make tests deterministic
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2025-01-10')); // 10th Jan 2025
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  describe('isSubscriptionActive', () => {
    it('returns true for active subscription with future end date', () => {
      const result = SubscriptionHelpers.isSubscriptionActive(mockSubscription);
      expect(result).toBe(true);
    });

    it('returns false for expired subscription', () => {
      const result = SubscriptionHelpers.isSubscriptionActive(mockExpiredSubscription);
      expect(result).toBe(false);
    });

    it('returns true for trial subscription within trial period', () => {
      const result = SubscriptionHelpers.isSubscriptionActive(mockTrialSubscription);
      expect(result).toBe(true);
    });

    it('returns false for null subscription', () => {
      const result = SubscriptionHelpers.isSubscriptionActive(null);
      expect(result).toBe(false);
    });

    it('returns false for cancelled subscription', () => {
      const cancelledSub = { ...mockSubscription, status: 'cancelled' as const };
      const result = SubscriptionHelpers.isSubscriptionActive(cancelledSub);
      expect(result).toBe(false);
    });
  });

  describe('isInTrial', () => {
    it('returns true for trial subscription within trial period', () => {
      const result = SubscriptionHelpers.isInTrial(mockTrialSubscription);
      expect(result).toBe(true);
    });

    it('returns false for active subscription', () => {
      const result = SubscriptionHelpers.isInTrial(mockSubscription);
      expect(result).toBe(false);
    });

    it('returns false for expired trial', () => {
      const expiredTrial = {
        ...mockTrialSubscription,
        trialEnd: new Date('2025-01-05') // past date
      };
      const result = SubscriptionHelpers.isInTrial(expiredTrial);
      expect(result).toBe(false);
    });
  });

  describe('getEffectiveStatus', () => {
    it('returns active for active subscription within period', () => {
      const result = SubscriptionHelpers.getEffectiveStatus(mockSubscription);
      expect(result).toBe('active');
    });

    it('returns expired for active subscription past period end', () => {
      const pastEndDate = {
        ...mockSubscription,
        currentPeriodEnd: new Date('2025-01-05')
      };
      const result = SubscriptionHelpers.getEffectiveStatus(pastEndDate);
      expect(result).toBe('expired');
    });

    it('returns trial for trial subscription within trial period', () => {
      const result = SubscriptionHelpers.getEffectiveStatus(mockTrialSubscription);
      expect(result).toBe('trial');
    });

    it('returns expired for trial subscription past trial end', () => {
      const expiredTrial = {
        ...mockTrialSubscription,
        trialEnd: new Date('2025-01-05')
      };
      const result = SubscriptionHelpers.getEffectiveStatus(expiredTrial);
      expect(result).toBe('expired');
    });

    it('returns expired for null subscription', () => {
      const result = SubscriptionHelpers.getEffectiveStatus(null);
      expect(result).toBe('expired');
    });
  });

  describe('getDaysRemaining', () => {
    it('returns correct days remaining for active subscription', () => {
      // Current date is Jan 10, period ends Feb 1 = 22 days
      const result = SubscriptionHelpers.getDaysRemaining(mockSubscription);
      expect(result).toBe(22);
    });

    it('returns correct days remaining for trial subscription', () => {
      // Current date is Jan 10, trial ends Jan 15 = 5 days
      const result = SubscriptionHelpers.getDaysRemaining(mockTrialSubscription);
      expect(result).toBe(5);
    });

    it('returns 0 for expired subscription', () => {
      const result = SubscriptionHelpers.getDaysRemaining(mockExpiredSubscription);
      expect(result).toBe(0);
    });

    it('returns null for null subscription', () => {
      const result = SubscriptionHelpers.getDaysRemaining(null);
      expect(result).toBeNull();
    });
  });

  describe('getFeatureAccess', () => {
    it('returns plan features for active subscription', () => {
      const result = SubscriptionHelpers.getFeatureAccess(mockPlan, mockSubscription);
      
      expect(result.maxUsers).toBe(50);
      expect(result.maxProjects).toBe(-1);
      expect(result.storageLimit).toBe(500);
      expect(result.supportLevel).toBe('priority');
      expect(result.features).toEqual(['Advanced analytics', 'API access', 'Custom workflows']);
    });

    it('returns restricted access for expired subscription', () => {
      const result = SubscriptionHelpers.getFeatureAccess(mockPlan, mockExpiredSubscription);
      
      expect(result.maxUsers).toBe(1);
      expect(result.maxProjects).toBe(1);
      expect(result.storageLimit).toBe(1);
      expect(result.supportLevel).toBe('basic');
      expect(result.features).toEqual([]);
    });

    it('returns restricted access for null subscription', () => {
      const result = SubscriptionHelpers.getFeatureAccess(mockPlan, null);
      
      expect(result.maxUsers).toBe(1);
      expect(result.maxProjects).toBe(1);
      expect(result.storageLimit).toBe(1);
      expect(result.supportLevel).toBe('basic');
      expect(result.features).toEqual([]);
    });
  });

  describe('hasFeatureAccess', () => {
    it('returns true for feature included in active subscription', () => {
      const result = SubscriptionHelpers.hasFeatureAccess('Advanced analytics', mockPlan, mockSubscription);
      expect(result).toBe(true);
    });

    it('returns false for feature not included in plan', () => {
      const result = SubscriptionHelpers.hasFeatureAccess('Non-existent feature', mockPlan, mockSubscription);
      expect(result).toBe(false);
    });

    it('returns false for expired subscription', () => {
      const result = SubscriptionHelpers.hasFeatureAccess('Advanced analytics', mockPlan, mockExpiredSubscription);
      expect(result).toBe(false);
    });
  });

  describe('canCreateProject', () => {
    it('returns true when under project limit', () => {
      const limitedPlan = { ...mockPlan, maxProjects: 10 };
      const result = SubscriptionHelpers.canCreateProject(5, limitedPlan, mockSubscription);
      expect(result).toBe(true);
    });

    it('returns false when at project limit', () => {
      const limitedPlan = { ...mockPlan, maxProjects: 10 };
      const result = SubscriptionHelpers.canCreateProject(10, limitedPlan, mockSubscription);
      expect(result).toBe(false);
    });

    it('returns true for unlimited projects', () => {
      const result = SubscriptionHelpers.canCreateProject(1000, mockPlan, mockSubscription);
      expect(result).toBe(true);
    });
  });

  describe('needsAttention', () => {
    it('returns high urgency for past due subscription', () => {
      const pastDueSub = { ...mockSubscription, status: 'past_due' as const };
      const result = SubscriptionHelpers.needsAttention(pastDueSub);
      
      expect(result.needsAttention).toBe(true);
      expect(result.urgency).toBe('high');
      expect(result.reason).toBe('Payment overdue');
    });

    it('returns high urgency for expired subscription', () => {
      const result = SubscriptionHelpers.needsAttention(mockExpiredSubscription);
      
      expect(result.needsAttention).toBe(true);
      expect(result.urgency).toBe('high');
      expect(result.reason).toBe('Subscription expired');
    });

    it('returns high urgency for subscription expiring in 3 days', () => {
      const soonExpiring = {
        ...mockSubscription,
        currentPeriodEnd: new Date('2025-01-13') // 3 days from current date
      };
      const result = SubscriptionHelpers.needsAttention(soonExpiring);
      
      expect(result.needsAttention).toBe(true);
      expect(result.urgency).toBe('high');
      expect(result.reason).toContain('expires in 3 days');
    });

    it('returns false for subscription with plenty of time', () => {
      const result = SubscriptionHelpers.needsAttention(mockSubscription);
      
      expect(result.needsAttention).toBe(false);
      expect(result.urgency).toBe('low');
    });
  });

  describe('getAnnualSavings', () => {
    it('calculates annual savings correctly', () => {
      const result = SubscriptionHelpers.getAnnualSavings(100, 1000);
      // Monthly: 100 * 12 = 1200, Annual: 1000, Savings: 200/1200 = 16.67% -> 17%
      expect(result).toBe(17);
    });

    it('returns 0 for free plan', () => {
      const result = SubscriptionHelpers.getAnnualSavings(0, 0);
      expect(result).toBe(0);
    });

    it('handles no savings case', () => {
      const result = SubscriptionHelpers.getAnnualSavings(100, 1200);
      expect(result).toBe(0);
    });
  });
});