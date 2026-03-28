'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useUserSubscription } from '@/hooks/useUserSubscription';
// Remove unused import

// SVG Icons
const CheckIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg
    className={className}
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 20 20"
    fill="currentColor"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.052-.143z"
      clipRule="evenodd"
    />
  </svg>
);

const CalendarIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg
    className={className}
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 20 20"
    fill="currentColor"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      d="M5.75 2a.75.75 0 01.75.75V4h7V2.75a.75.75 0 011.5 0V4h.25A2.75 2.75 0 0118 6.75v8.5A2.75 2.75 0 0115.25 18H4.75A2.75 2.75 0 012 15.25v-8.5A2.75 2.75 0 014.75 4H5V2.75A.75.75 0 015.75 2zm-1 5.5c0-.414.336-.75.75-.75h10.5a.75.75 0 01.75.75v1.25a.75.75 0 01-.75.75H5.5a.75.75 0 01-.75-.75V7.5z"
      clipRule="evenodd"
    />
  </svg>
);

export default function MembershipTab() {
  const { user } = useAuth();
  const { 
    subscription, 
    plan, 
    loading, 
    error, 
    isActive, 
    isOnTrial,
    daysUntilExpiry,
    trialDaysRemaining 
  } = useUserSubscription(user?.uid || null);

  const [daysRemaining, setDaysRemaining] = useState(0);
  const [progress, setProgress] = useState(0);

  // Calculate days remaining and progress based on real subscription data
  useEffect(() => {
    if (!subscription) return;

    let endDate: Date;
    let startDate: Date;
    
    if (subscription.status === 'trial' && subscription.trialEnd) {
      endDate = subscription.trialEnd;
      startDate = subscription.createdAt;
      setDaysRemaining(trialDaysRemaining || 0);
    } else if (subscription.currentPeriodEnd) {
      endDate = subscription.currentPeriodEnd;
      startDate = subscription.currentPeriodStart || subscription.createdAt;
      setDaysRemaining(daysUntilExpiry || 0);
    } else {
      return;
    }

    // Calculate progress percentage
    const today = new Date();
    const totalDuration = endDate.getTime() - startDate.getTime();
    const elapsedDuration = today.getTime() - startDate.getTime();
    const progressPercentage = Math.min(100, Math.max(0, (elapsedDuration / totalDuration) * 100));
    
    setProgress(progressPercentage);
  }, [subscription, trialDaysRemaining, daysUntilExpiry]);

  // Format end date based on real subscription data
  const getEndDate = () => {
    if (!subscription) return null;
    
    if (subscription.status === 'trial' && subscription.trialEnd) {
      return subscription.trialEnd;
    } else if (subscription.currentPeriodEnd) {
      return subscription.currentPeriodEnd;
    }
    return null;
  };

  const formattedEndDate = getEndDate()?.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }) || 'Unknown';

  // Loading state
  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your membership details...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">Error loading membership details: {error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="bg-indigo-500 text-white px-4 py-2 rounded-lg hover:bg-indigo-600 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // No subscription state
  if (!subscription) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Account Setup Issue</h2>
          <p className="text-gray-600 mb-6">There seems to be an issue with your account setup. Please contact support.</p>
          <button 
            className="bg-red-500 text-white font-semibold py-3 px-6 rounded-lg shadow-sm hover:bg-red-600 transition-all duration-200"
            onClick={() => window.location.reload()}
          >
            Reload Page
          </button>
        </div>
      </div>
    );
  }

  const getStatusSection = () => {
    if (isOnTrial) {
      return (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900">Your 3-Month Free Trial</h3>
          <p className="mt-2 text-gray-600">You&apos;re currently enjoying our premium features for free. Don&apos;t miss out!</p>
          
          <div className="mt-4 bg-white rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h4 className="text-sm font-medium text-gray-800 flex items-center gap-2">
              Your trial ends on {formattedEndDate}
              <CalendarIcon className="w-4 h-4 text-gray-500" />
            </h4>
            <span className="text-xs font-medium text-indigo-600 bg-indigo-100 px-3 py-1 rounded-full">
              {daysRemaining} days remaining
            </span>
          </div>

          <div className="mt-3">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-indigo-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          </div>

          <button 
            className="mt-4 w-full bg-indigo-500 text-white font-semibold py-2 px-4 rounded-lg shadow-sm hover:bg-indigo-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            onClick={() => alert('Redirect to upgrade flow')}
          >
            Upgrade to Pro & Keep Access
          </button>
        </div>
      );
    }

    if (isActive) {
      return (
        <div className="bg-green-50 border border-green-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900">Pro Plan - Active</h3>
          <p className="mt-2 text-gray-600">Your subscription is active and all features are available.</p>
          
          <div className="mt-4 bg-white rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h4 className="text-sm font-medium text-gray-800 flex items-center gap-2">
              Renews on {formattedEndDate}
              <CalendarIcon className="w-4 h-4 text-gray-500" />
            </h4>
            <span className="text-xs font-medium text-green-600 bg-green-100 px-3 py-1 rounded-full">
              {daysRemaining} days until renewal
            </span>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row gap-3">
            <button 
              className="flex-1 bg-indigo-500 text-white font-semibold py-2 px-4 rounded-lg shadow-sm hover:bg-indigo-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              onClick={() => alert('Redirect to billing portal')}
            >
              Manage Billing
            </button>
            <button 
              className="flex-1 bg-gray-100 text-gray-700 font-semibold py-2 px-4 rounded-lg hover:bg-gray-200 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
              onClick={() => alert('Cancel subscription flow')}
            >
              Cancel Subscription
            </button>
          </div>
        </div>
      );
    }

    // Expired status
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900">Subscription Expired</h3>
        <p className="mt-2 text-red-600">Your subscription has expired. Renew now to regain access to all features.</p>
        
        <div className="mt-4 bg-white rounded-lg p-4">
          <h4 className="text-sm font-medium text-red-800 flex items-center gap-2">
            Expired on {formattedEndDate}
            <CalendarIcon className="w-4 h-4 text-red-500" />
          </h4>
        </div>

        <button 
          className="mt-4 w-full bg-indigo-500 text-white font-semibold py-2 px-4 rounded-lg shadow-sm hover:bg-indigo-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          onClick={() => alert('Redirect to renewal flow')}
        >
          Renew Subscription
        </button>
      </div>
    );
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Membership</h2>
        
        {/* Current Status */}
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Current Status</h3>
          {getStatusSection()}
        </div>

        {/* Available Features */}
        <div className="mb-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Your Features</h3>
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <p className="text-sm text-gray-600 mb-4">
              {isOnTrial 
                ? 'Features included in your trial:' 
                : isActive 
                  ? 'Features included in your Pro Plan:' 
                  : 'Features you can access by renewing:'
              }
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-gray-700">
              {(plan?.features || [
                'Post Unlimited Campaigns',
                'See Advanced Campaign Insights', 
                'Unlimited Direct Messaging',
                'Unlimited Network Requests',
                'Premium Badge & Profile Highlighting'
              ]).map((feature, index) => (
                <div key={index} className="flex items-center gap-3">
                  <CheckIcon className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                  <span className="text-sm">{feature}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Plan Details */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Plan Details</h3>
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h4 className="text-md font-semibold text-gray-900">Pro Plan</h4>
                <p className="text-sm text-gray-600">For Scaling & Maximizing Partnerships</p>
              </div>
              <p className="text-lg font-bold text-gray-900">
                ${plan?.price?.monthly || 99}
                <span className="text-sm font-normal text-gray-500">/ per month</span>
              </p>
            </div>
            
            <button 
              className="w-full bg-indigo-100 text-indigo-700 font-semibold py-2 px-4 rounded-lg hover:bg-indigo-200 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              onClick={() => alert('Redirect to plan selection/upgrade')}
            >
              {isActive ? 'Current Plan' : 'Choose Plan'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}