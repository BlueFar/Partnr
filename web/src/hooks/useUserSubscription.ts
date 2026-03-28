'use client';

import { useState, useEffect } from 'react';
import { UserSubscription, SubscriptionStatus, SubscriptionPlan } from '../types/subscription';
import { UserProfile } from '../types/user';
import { UserSubscriptionService } from '../services/subscriptionService';
import { SubscriptionPlansService } from '../services/subscriptionService';
import { UserService } from '../services/userService';

interface UseUserSubscriptionReturn {
  subscription: UserSubscription | null;
  plan: SubscriptionPlan | null;
  userProfile: UserProfile | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  isActive: boolean;
  isExpired: boolean;
  isOnTrial: boolean;
  daysUntilExpiry: number | null;
  trialDaysRemaining: number | null;
}

export function useUserSubscription(userId: string | null): UseUserSubscriptionReturn {
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [plan, setPlan] = useState<SubscriptionPlan | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(!!userId);
  const [error, setError] = useState<string | null>(null);

  const fetchUserSubscription = async () => {
    if (!userId) {
      setSubscription(null);
      setPlan(null);
      setUserProfile(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Fetch user profile and subscription in parallel
      const [userProfileData, subscriptionData] = await Promise.all([
        UserService.getUserProfile(userId),
        UserSubscriptionService.getUserSubscription(userId)
      ]);

      setUserProfile(userProfileData);
      setSubscription(subscriptionData);

      // If subscription exists, fetch the plan details
      if (subscriptionData) {
        const planData = await SubscriptionPlansService.getPlanById(subscriptionData.planId);
        setPlan(planData);
      } else {
        setPlan(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch user subscription');
      console.error('Error fetching user subscription:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserSubscription();
  }, [userId]);

  // Derived values
  const isActive = subscription?.status === 'active';
  const isExpired = subscription?.status === 'expired';
  const isOnTrial = subscription?.status === 'trial';

  const daysUntilExpiry = subscription?.currentPeriodEnd
    ? Math.ceil((subscription.currentPeriodEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  const trialDaysRemaining = subscription?.trialEnd
    ? Math.ceil((subscription.trialEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  return {
    subscription,
    plan,
    userProfile,
    loading,
    error,
    refetch: fetchUserSubscription,
    isActive,
    isExpired,
    isOnTrial,
    daysUntilExpiry,
    trialDaysRemaining
  };
}

interface UseSubscriptionStatusReturn {
  status: SubscriptionStatus;
  loading: boolean;
  updateStatus: (newStatus: SubscriptionStatus, subscriptionId?: string) => Promise<void>;
}

export function useSubscriptionStatus(userId: string | null): UseSubscriptionStatusReturn {
  const [status, setStatus] = useState<SubscriptionStatus>('trial');
  const [loading, setLoading] = useState(!!userId);

  useEffect(() => {
    if (!userId) {
      setStatus('trial');
      setLoading(false);
      return;
    }

    setLoading(true);
    
    // Subscribe to real-time status updates
    const unsubscribe = UserService.subscribeToUserSubscriptionStatus(userId, (newStatus) => {
      setStatus(newStatus);
      setLoading(false);
    });

    return unsubscribe;
  }, [userId]);

  const updateStatus = async (newStatus: SubscriptionStatus, subscriptionId?: string) => {
    if (!userId) return;
    
    await UserService.updateSubscriptionStatus(userId, newStatus, subscriptionId);
  };

  return {
    status,
    loading,
    updateStatus
  };
}