'use client';

import React from 'react';
import { SubscriptionStatus, UserSubscription, SubscriptionPlan } from '../types/subscription';

interface SubscriptionStatusCardProps {
  subscription: UserSubscription | null;
  plan: SubscriptionPlan | null;
  className?: string;
}

export function SubscriptionStatusCard({ subscription, plan, className = '' }: SubscriptionStatusCardProps) {
  const getStatusColor = (status: SubscriptionStatus) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'trial':
        return 'bg-blue-100 text-blue-800';
      case 'expired':
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'past_due':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: SubscriptionStatus) => {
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
        return 'Past Due';
      default:
        return 'Unknown';
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getDaysRemaining = (endDate: Date) => {
    const now = new Date();
    const diffTime = endDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getTrialDaysRemaining = () => {
    if (!subscription?.trialEnd) return null;
    return getDaysRemaining(subscription.trialEnd);
  };

  const getPeriodDaysRemaining = () => {
    if (!subscription?.currentPeriodEnd) return null;
    return getDaysRemaining(subscription.currentPeriodEnd);
  };

  if (!subscription) {
    return (
      <div className={`bg-white border border-gray-200 rounded-lg p-6 ${className}`}>
        <div className="text-center">
          <div className="text-gray-500 mb-2">No active subscription</div>
          <div className="text-sm text-gray-400">
            Start your journey with a free trial
          </div>
        </div>
      </div>
    );
  }

  const trialDaysRemaining = getTrialDaysRemaining();
  const periodDaysRemaining = getPeriodDaysRemaining();
  const isTrialActive = subscription.status === 'trial' && trialDaysRemaining && trialDaysRemaining > 0;

  return (
    <div className={`bg-white border border-gray-200 rounded-lg p-6 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Subscription Status
        </h3>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(subscription.status)}`}>
          {getStatusLabel(subscription.status)}
        </span>
      </div>

      {plan && (
        <div className="mb-4">
          <div className="text-gray-700 font-medium">{plan.displayName}</div>
          <div className="text-sm text-gray-500">{plan.description}</div>
        </div>
      )}

      <div className="space-y-3">
        {isTrialActive && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-blue-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
              </svg>
              <div>
                <div className="text-sm font-medium text-blue-900">
                  Free Trial Active
                </div>
                <div className="text-xs text-blue-700">
                  {trialDaysRemaining} days remaining
                </div>
              </div>
            </div>
          </div>
        )}

        {subscription.status === 'active' && periodDaysRemaining && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-green-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              <div>
                <div className="text-sm font-medium text-green-900">
                  Active Subscription
                </div>
                <div className="text-xs text-green-700">
                  Renews in {periodDaysRemaining} days
                </div>
              </div>
            </div>
          </div>
        )}

        {(subscription.status === 'expired' || subscription.status === 'cancelled') && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-red-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <div>
                <div className="text-sm font-medium text-red-900">
                  {subscription.status === 'expired' ? 'Subscription Expired' : 'Subscription Cancelled'}
                </div>
                <div className="text-xs text-red-700">
                  {subscription.status === 'expired' 
                    ? `Expired on ${formatDate(subscription.currentPeriodEnd)}`
                    : `Cancelled on ${subscription.cancelledAt ? formatDate(subscription.cancelledAt) : 'Unknown date'}`
                  }
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="border-t border-gray-200 pt-3 mt-3">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-gray-500">Billing Cycle</dt>
              <dd className="text-gray-900 font-medium capitalize">
                {subscription.billingCycle}
              </dd>
            </div>
            
            {subscription.currentPeriodStart && (
              <div>
                <dt className="text-gray-500">Period Start</dt>
                <dd className="text-gray-900 font-medium">
                  {formatDate(subscription.currentPeriodStart)}
                </dd>
              </div>
            )}
            
            {subscription.currentPeriodEnd && (
              <div>
                <dt className="text-gray-500">Period End</dt>
                <dd className="text-gray-900 font-medium">
                  {formatDate(subscription.currentPeriodEnd)}
                </dd>
              </div>
            )}

            {subscription.cancelAtPeriodEnd && (
              <div className="sm:col-span-2">
                <dt className="text-gray-500">Cancellation</dt>
                <dd className="text-orange-600 font-medium">
                  Will cancel at period end
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    </div>
  );
}