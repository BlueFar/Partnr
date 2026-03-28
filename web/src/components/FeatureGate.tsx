'use client';

import React from 'react';
import { SubscriptionPlan, UserSubscription } from '../types/subscription';
import { SubscriptionHelpers } from '../utils/subscriptionHelpers';

interface FeatureGateProps {
  featureName: string;
  plan: SubscriptionPlan | null;
  subscription: UserSubscription | null;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  upgradePrompt?: boolean;
  className?: string;
}

export function FeatureGate({
  featureName,
  plan,
  subscription,
  children,
  fallback,
  upgradePrompt = true,
  className = ''
}: FeatureGateProps) {
  const hasAccess = SubscriptionHelpers.hasFeatureAccess(featureName, plan, subscription);

  if (hasAccess) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  if (!upgradePrompt) {
    return null;
  }

  return (
    <div className={`bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-6 text-center ${className}`}>
      <div className="max-w-sm mx-auto">
        <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m0 0v-3m0 3h3m-3 0h-3m-3-9a9 9 0 1118 0 9 9 0 01-18 0z" />
        </svg>
        
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Premium Feature
        </h3>
        
        <p className="text-gray-600 text-sm mb-4">
          "{featureName}" requires a paid subscription. Upgrade your plan to unlock this feature.
        </p>

        <button
          onClick={() => window.location.href = '/membership'}
          className="bg-blue-500 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-600 transition-colors"
        >
          Upgrade Plan
        </button>
      </div>
    </div>
  );
}

interface LimitGateProps {
  currentCount: number;
  limit: number;
  resourceName: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  className?: string;
}

export function LimitGate({
  currentCount,
  limit,
  resourceName,
  children,
  fallback,
  className = ''
}: LimitGateProps) {
  const hasCapacity = limit === -1 || currentCount < limit;

  if (hasCapacity) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  return (
    <div className={`bg-yellow-50 border-2 border-yellow-200 rounded-lg p-6 text-center ${className}`}>
      <div className="max-w-sm mx-auto">
        <svg className="w-12 h-12 text-yellow-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.732 15.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
        
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          {resourceName} Limit Reached
        </h3>
        
        <p className="text-gray-600 text-sm mb-4">
          You've reached your limit of {limit} {resourceName.toLowerCase()}. 
          Upgrade your plan to add more.
        </p>

        <button
          onClick={() => window.location.href = '/membership'}
          className="bg-blue-500 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-600 transition-colors"
        >
          Upgrade Plan
        </button>
      </div>
    </div>
  );
}

interface SubscriptionExpiredProps {
  subscription: UserSubscription | null;
  children: React.ReactNode;
  gracePeriodDays?: number;
  className?: string;
}

export function SubscriptionExpiredGate({
  subscription,
  children,
  gracePeriodDays = 7,
  className = ''
}: SubscriptionExpiredProps) {
  if (!subscription) {
    return (
      <div className={`bg-red-50 border-2 border-red-200 rounded-lg p-6 text-center ${className}`}>
        <div className="max-w-md mx-auto">
          <svg className="w-12 h-12 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            No Active Subscription
          </h3>
          
          <p className="text-gray-600 text-sm mb-4">
            You don't have an active subscription. Start with a free trial to access all features.
          </p>

          <button
            onClick={() => window.location.href = '/subscription'}
            className="bg-blue-500 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-600 transition-colors"
          >
            Start Free Trial
          </button>
        </div>
      </div>
    );
  }

  const isActive = SubscriptionHelpers.isSubscriptionActive(subscription);
  
  if (isActive) {
    return <>{children}</>;
  }

  // Check if within grace period
  const now = new Date();
  const endDate = subscription.status === 'trial' && subscription.trialEnd 
    ? subscription.trialEnd 
    : subscription.currentPeriodEnd;
  
  const daysSinceExpired = Math.floor((now.getTime() - endDate.getTime()) / (1000 * 60 * 60 * 24));
  const inGracePeriod = daysSinceExpired <= gracePeriodDays;

  if (inGracePeriod) {
    return (
      <div className={className}>
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <svg className="w-5 h-5 text-orange-400 mr-3" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <div>
              <div className="text-sm font-medium text-orange-900">
                Subscription Expired - Grace Period
              </div>
              <div className="text-xs text-orange-700">
                Renew within {gracePeriodDays - daysSinceExpired} days to avoid losing access
              </div>
            </div>
            <button
              onClick={() => window.location.href = '/subscription'}
              className="ml-auto bg-orange-500 text-white px-3 py-1 rounded text-sm hover:bg-orange-600 transition-colors"
            >
              Renew Now
            </button>
          </div>
        </div>
        {children}
      </div>
    );
  }

  return (
    <div className={`bg-red-50 border-2 border-red-200 rounded-lg p-6 text-center ${className}`}>
      <div className="max-w-md mx-auto">
        <svg className="w-12 h-12 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728L5.636 5.636m12.728 12.728L18.364 5.636" />
        </svg>
        
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Subscription Expired
        </h3>
        
        <p className="text-gray-600 text-sm mb-4">
          Your subscription expired {daysSinceExpired} days ago. 
          Please renew to continue accessing your data and features.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => window.location.href = '/subscription'}
            className="bg-blue-500 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-600 transition-colors"
          >
            Renew Subscription
          </button>
          <button
            onClick={() => window.location.href = '/account/export'}
            className="bg-gray-500 text-white px-4 py-2 rounded-lg font-medium hover:bg-gray-600 transition-colors"
          >
            Export Data
          </button>
        </div>
      </div>
    </div>
  );
}