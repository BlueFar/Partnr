'use client';

import { useState, useEffect } from 'react';
import { SubscriptionPlan } from '../types/subscription';
import { SubscriptionPlansService } from '../services/subscriptionService';

interface UseSubscriptionPlansReturn {
  plans: SubscriptionPlan[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  getPlanById: (planId: string) => SubscriptionPlan | undefined;
  getPopularPlan: () => SubscriptionPlan | undefined;
  getFreePlan: () => SubscriptionPlan | undefined;
}

export function useSubscriptionPlans(): UseSubscriptionPlansReturn {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPlans = async () => {
    try {
      setLoading(true);
      setError(null);
      const fetchedPlans = await SubscriptionPlansService.getAllPlans();
      setPlans(fetchedPlans);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch subscription plans');
      console.error('Error fetching subscription plans:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  const getPlanById = (planId: string): SubscriptionPlan | undefined => {
    return plans.find(plan => plan.id === planId);
  };

  const getPopularPlan = (): SubscriptionPlan | undefined => {
    return plans.find(plan => plan.popular);
  };

  const getFreePlan = (): SubscriptionPlan | undefined => {
    return plans.find(plan => plan.price.monthly === 0);
  };

  return {
    plans,
    loading,
    error,
    refetch: fetchPlans,
    getPlanById,
    getPopularPlan,
    getFreePlan
  };
}

interface UseSubscriptionPlanReturn {
  plan: SubscriptionPlan | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useSubscriptionPlan(planId: string | null): UseSubscriptionPlanReturn {
  const [plan, setPlan] = useState<SubscriptionPlan | null>(null);
  const [loading, setLoading] = useState(!!planId);
  const [error, setError] = useState<string | null>(null);

  const fetchPlan = async () => {
    if (!planId) {
      setPlan(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const fetchedPlan = await SubscriptionPlansService.getPlanById(planId);
      setPlan(fetchedPlan);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch subscription plan');
      console.error('Error fetching subscription plan:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlan();
  }, [planId]);

  return {
    plan,
    loading,
    error,
    refetch: fetchPlan
  };
}