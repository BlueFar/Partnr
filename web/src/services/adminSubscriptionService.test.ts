import { AdminSubscriptionService } from './adminSubscriptionService';
import { UserService } from './userService';
import { UserSubscriptionService } from './subscriptionService';
import { AdminAuditService } from './adminAuditService';

// Mock the services
jest.mock('./userService');
jest.mock('./subscriptionService');
jest.mock('./adminAuditService');

const mockUserService = UserService as jest.Mocked<typeof UserService>;
const mockUserSubscriptionService = UserSubscriptionService as jest.Mocked<typeof UserSubscriptionService>;
const mockAdminAuditService = AdminAuditService as jest.Mocked<typeof AdminAuditService>;

const mockUserProfile = {
  id: 'user-123',
  email: 'test@example.com',
  displayName: 'Test User',
  subscription_status: 'trial' as const,
  createdAt: new Date(),
  updatedAt: new Date()
};

const mockSubscription = {
  id: 'sub-123',
  userId: 'user-123',
  planId: 'starter',
  status: 'active' as const,
  billingCycle: 'monthly' as const,
  currentPeriodStart: new Date(),
  currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
  cancelAtPeriodEnd: false,
  createdAt: new Date(),
  updatedAt: new Date()
};

describe('AdminSubscriptionService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('updateUserSubscriptionStatus', () => {
    it('successfully updates subscription status and logs action', async () => {
      mockUserService.getUserProfile.mockResolvedValue(mockUserProfile);
      mockUserService.updateSubscriptionStatus.mockResolvedValue(undefined);
      mockAdminAuditService.logSubscriptionStatusUpdate.mockResolvedValue('audit-123');

      await AdminSubscriptionService.updateUserSubscriptionStatus(
        'user-123',
        'active',
        'Manual activation by admin'
      );

      expect(mockUserService.getUserProfile).toHaveBeenCalledWith('user-123');
      expect(mockUserService.updateSubscriptionStatus).toHaveBeenCalledWith('user-123', 'active', undefined);
      expect(mockAdminAuditService.logSubscriptionStatusUpdate).toHaveBeenCalledWith(
        'user-123',
        'test@example.com',
        'trial',
        'active',
        'Manual activation by admin',
        undefined
      );
    });

    it('logs failed action when update fails', async () => {
      const error = new Error('Update failed');
      mockUserService.getUserProfile.mockResolvedValue(mockUserProfile);
      mockUserService.updateSubscriptionStatus.mockRejectedValue(error);
      mockAdminAuditService.logAction.mockResolvedValue('audit-123');

      await expect(
        AdminSubscriptionService.updateUserSubscriptionStatus('user-123', 'active')
      ).rejects.toThrow('Update failed');

      expect(mockAdminAuditService.logAction).toHaveBeenCalledWith(
        'user-123',
        'test@example.com',
        {
          userId: 'user-123',
          action: 'subscription_status_update',
          newValue: 'active',
          reason: undefined,
          metadata: { subscriptionId: undefined }
        },
        false,
        'Update failed'
      );
    });

    it('throws error when user not found', async () => {
      mockUserService.getUserProfile.mockResolvedValue(null);

      await expect(
        AdminSubscriptionService.updateUserSubscriptionStatus('user-123', 'active')
      ).rejects.toThrow('User not found');
    });
  });

  describe('assignPlanToUser', () => {
    it('creates new subscription when user has none', async () => {
      mockUserService.getUserProfile.mockResolvedValue(mockUserProfile);
      mockUserSubscriptionService.getUserSubscription.mockResolvedValue(null);
      mockUserSubscriptionService.createUserSubscription.mockResolvedValue('sub-123');
      mockUserService.updateSubscriptionStatus.mockResolvedValue(undefined);
      mockAdminAuditService.logPlanAssignment.mockResolvedValue('audit-123');

      const result = await AdminSubscriptionService.assignPlanToUser(
        'user-123',
        'professional',
        'monthly',
        'Upgrade for user'
      );

      expect(result).toBe('sub-123');
      expect(mockUserSubscriptionService.createUserSubscription).toHaveBeenCalled();
      expect(mockUserService.updateSubscriptionStatus).toHaveBeenCalledWith('user-123', 'active', 'sub-123');
      expect(mockAdminAuditService.logPlanAssignment).toHaveBeenCalledWith(
        'user-123',
        'test@example.com',
        'professional',
        undefined,
        'Upgrade for user'
      );
    });

    it('updates existing subscription when user has one', async () => {
      mockUserService.getUserProfile.mockResolvedValue(mockUserProfile);
      mockUserSubscriptionService.getUserSubscription.mockResolvedValue(mockSubscription);
      mockUserSubscriptionService.updateUserSubscription.mockResolvedValue(undefined);
      mockUserService.updateSubscriptionStatus.mockResolvedValue(undefined);
      mockAdminAuditService.logPlanAssignment.mockResolvedValue('audit-123');

      const result = await AdminSubscriptionService.assignPlanToUser(
        'user-123',
        'professional',
        'annual'
      );

      expect(result).toBe('sub-123');
      expect(mockUserSubscriptionService.updateUserSubscription).toHaveBeenCalled();
      expect(mockAdminAuditService.logPlanAssignment).toHaveBeenCalledWith(
        'user-123',
        'test@example.com',
        'professional',
        'starter',
        undefined
      );
    });
  });

  describe('cancelUserSubscription', () => {
    it('cancels subscription immediately when requested', async () => {
      mockUserService.getUserProfile.mockResolvedValue(mockUserProfile);
      mockUserSubscriptionService.getUserSubscription.mockResolvedValue(mockSubscription);
      mockUserSubscriptionService.updateUserSubscription.mockResolvedValue(undefined);
      mockUserService.updateSubscriptionStatus.mockResolvedValue(undefined);
      mockAdminAuditService.logAction.mockResolvedValue('audit-123');

      await AdminSubscriptionService.cancelUserSubscription(
        'user-123',
        true,
        'User requested cancellation'
      );

      expect(mockUserSubscriptionService.updateUserSubscription).toHaveBeenCalledWith(
        'sub-123',
        expect.objectContaining({
          status: 'cancelled',
          cancelAtPeriodEnd: false
        })
      );
      expect(mockUserService.updateSubscriptionStatus).toHaveBeenCalledWith('user-123', 'cancelled', 'sub-123');
    });

    it('schedules cancellation at period end when not immediate', async () => {
      mockUserService.getUserProfile.mockResolvedValue(mockUserProfile);
      mockUserSubscriptionService.getUserSubscription.mockResolvedValue(mockSubscription);
      mockUserSubscriptionService.updateUserSubscription.mockResolvedValue(undefined);
      mockAdminAuditService.logAction.mockResolvedValue('audit-123');

      await AdminSubscriptionService.cancelUserSubscription(
        'user-123',
        false,
        'Scheduled cancellation'
      );

      expect(mockUserSubscriptionService.updateUserSubscription).toHaveBeenCalledWith(
        'sub-123',
        expect.objectContaining({
          cancelAtPeriodEnd: true
        })
      );
      expect(mockUserService.updateSubscriptionStatus).not.toHaveBeenCalled();
    });

    it('throws error when subscription not found', async () => {
      mockUserService.getUserProfile.mockResolvedValue(mockUserProfile);
      mockUserSubscriptionService.getUserSubscription.mockResolvedValue(null);

      await expect(
        AdminSubscriptionService.cancelUserSubscription('user-123', true)
      ).rejects.toThrow('No active subscription found');
    });
  });

  describe('extendUserSubscription', () => {
    it('extends subscription by specified days', async () => {
      mockUserService.getUserProfile.mockResolvedValue(mockUserProfile);
      mockUserSubscriptionService.getUserSubscription.mockResolvedValue(mockSubscription);
      mockUserSubscriptionService.updateUserSubscription.mockResolvedValue(undefined);
      mockAdminAuditService.logAction.mockResolvedValue('audit-123');

      await AdminSubscriptionService.extendUserSubscription(
        'user-123',
        30,
        'Courtesy extension'
      );

      const expectedNewEndDate = new Date(mockSubscription.currentPeriodEnd.getTime() + (30 * 24 * 60 * 60 * 1000));

      expect(mockUserSubscriptionService.updateUserSubscription).toHaveBeenCalledWith(
        'sub-123',
        expect.objectContaining({
          currentPeriodEnd: expect.any(Date)
        })
      );

      // Verify the extension calculation
      const updateCall = mockUserSubscriptionService.updateUserSubscription.mock.calls[0][1];
      const actualEndDate = updateCall.currentPeriodEnd as Date;
      const expectedTimeDiff = 30 * 24 * 60 * 60 * 1000;
      const actualTimeDiff = actualEndDate.getTime() - mockSubscription.currentPeriodEnd.getTime();
      
      expect(actualTimeDiff).toBe(expectedTimeDiff);
    });
  });

  describe('getSubscriptionStats', () => {
    it('returns correct subscription statistics', async () => {
      const mockActiveUsers = [{ ...mockUserProfile, id: '1' }, { ...mockUserProfile, id: '2' }];
      const mockTrialUsers = [{ ...mockUserProfile, id: '3' }];
      const mockExpiredUsers = [{ ...mockUserProfile, id: '4' }];
      const mockCancelledUsers = [{ ...mockUserProfile, id: '5' }];

      mockUserService.getUsersBySubscriptionStatus
        .mockResolvedValueOnce(mockActiveUsers)
        .mockResolvedValueOnce(mockTrialUsers)
        .mockResolvedValueOnce(mockExpiredUsers)
        .mockResolvedValueOnce(mockCancelledUsers);

      const stats = await AdminSubscriptionService.getSubscriptionStats();

      expect(stats).toEqual({
        totalUsers: 5,
        activeSubscriptions: 2,
        trialUsers: 1,
        expiredSubscriptions: 1,
        cancelledSubscriptions: 1
      });
    });
  });

  describe('bulkUpdateExpiredSubscriptions', () => {
    it('updates expired subscriptions correctly', async () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000); // 1 day ago
      const futureDate = new Date(Date.now() + 24 * 60 * 60 * 1000); // 1 day from now

      const activeUser = { ...mockUserProfile, id: 'active-user' };
      const trialUser = { ...mockUserProfile, id: 'trial-user' };

      mockUserService.getUsersBySubscriptionStatus
        .mockResolvedValueOnce([activeUser]) // active users
        .mockResolvedValueOnce([trialUser]); // trial users

      // Mock expired active subscription
      const expiredActiveSubscription = {
        ...mockSubscription,
        currentPeriodEnd: pastDate
      };

      // Mock expired trial subscription
      const expiredTrialSubscription = {
        ...mockSubscription,
        status: 'trial' as const,
        trialEnd: pastDate
      };

      mockUserSubscriptionService.getUserSubscription
        .mockResolvedValueOnce(expiredActiveSubscription)
        .mockResolvedValueOnce(expiredTrialSubscription);

      // Mock the updateUserSubscriptionStatus method
      const updateSpy = jest.spyOn(AdminSubscriptionService, 'updateUserSubscriptionStatus');
      updateSpy.mockResolvedValue(undefined);

      const result = await AdminSubscriptionService.bulkUpdateExpiredSubscriptions();

      expect(result).toEqual({ updated: 2, errors: 0 });
      expect(updateSpy).toHaveBeenCalledTimes(2);
      expect(updateSpy).toHaveBeenCalledWith('active-user', 'expired', 'Automated expiration check');
      expect(updateSpy).toHaveBeenCalledWith('trial-user', 'expired', 'Automated expiration check');

      updateSpy.mockRestore();
    });
  });
});