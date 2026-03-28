'use client';

import React, { useState, useEffect } from 'react';
import { SubscriptionPlan } from '../types/subscription';
import { SubscriptionPlanCard } from './SubscriptionPlanCard';
import { SubscriptionPlansService } from '../services/subscriptionService';

interface SubscriptionPlansGridProps {
  onPlanSelect?: (plan: SubscriptionPlan, billingCycle: 'monthly' | 'annual') => void;
  selectedPlanId?: string;
  showTrialInfo?: boolean;
  className?: string;
}

export function SubscriptionPlansGrid({ 
  onPlanSelect, 
  selectedPlanId,
  showTrialInfo = true,
  className = ''
}: SubscriptionPlansGridProps) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      setLoading(true);
      setError(null);
      const fetchedPlans = await SubscriptionPlansService.getAllPlans();
      setPlans(fetchedPlans);
    } catch (err) {
      setError('Failed to load subscription plans. Please try again.');
      console.error('Error loading plans:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePlanSelect = (plan: SubscriptionPlan, cycle: 'monthly' | 'annual') => {
    if (onPlanSelect) {
      onPlanSelect(plan, cycle);
    }
  };

  if (loading) {
    return (
      <div className={`flex justify-center items-center py-12 ${className}`}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <span className="ml-3 text-gray-600">Loading subscription plans...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`text-center py-12 ${className}`}>
        <div className="text-red-600 mb-4">{error}</div>
        <button
          onClick={loadPlans}
          className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (plans.length === 0) {
    return (
      <div className={`text-center py-12 text-gray-600 ${className}`}>
        No subscription plans available at the moment.
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Billing Cycle Toggle */}
      <div className="flex justify-center mb-8">
        <div className="bg-gray-100 rounded-lg p-1 flex">
          <button
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              billingCycle === 'monthly'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
            onClick={() => setBillingCycle('monthly')}
          >
            Monthly
          </button>
          <button
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              billingCycle === 'annual'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
            onClick={() => setBillingCycle('annual')}
          >
            Annual
            <span className="ml-1 text-xs text-green-600 font-semibold">Save up to 20%</span>
          </button>
        </div>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {plans.map((plan) => (
          <SubscriptionPlanCard
            key={plan.id}
            plan={plan}
            billingCycle={billingCycle}
            isSelected={selectedPlanId === plan.id}
            onSelect={handlePlanSelect}
            showTrialInfo={showTrialInfo}
          />
        ))}
      </div>

      {/* Features Comparison Note */}
      <div className="mt-12 text-center">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Need help choosing?
        </h3>
        <p className="text-gray-600 mb-6">
          All plans include our core features. Upgrade anytime for more users, storage, and premium support.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto text-sm">
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="font-medium text-gray-900 mb-2">🚀 Perfect for Startups</div>
            <div className="text-gray-600">Start with our free trial, then choose Starter for small teams</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="font-medium text-gray-900 mb-2">🏢 Growing Teams</div>
            <div className="text-gray-600">Professional plan offers unlimited projects and advanced features</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="font-medium text-gray-900 mb-2">🏭 Enterprise</div>
            <div className="text-gray-600">Full customization, dedicated support, and enterprise security</div>
          </div>
        </div>
      </div>
    </div>
  );
}