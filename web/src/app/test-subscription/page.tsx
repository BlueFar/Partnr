'use client';

import React, { useState, useEffect } from 'react';
import { SubscriptionPlansGrid } from '../../components/SubscriptionPlansGrid';
import { SubscriptionStatusCard } from '../../components/SubscriptionStatusCard';
import { AdminSubscriptionManager } from '../../components/AdminSubscriptionManager';
import { FeatureGate, LimitGate } from '../../components/FeatureGate';
import { useSubscriptionPlans } from '../../hooks/useSubscriptionPlans';
import { useUserSubscription } from '../../hooks/useUserSubscription';
import { seedSubscriptionPlans } from '../../utils/seedSubscriptionPlans';
import { setupUserMembership } from '../../utils/setupUserMembership';
import { SubscriptionPlan } from '../../types/subscription';

export default function TestSubscriptionPage() {
  const [currentView, setCurrentView] = useState<'plans' | 'status' | 'admin' | 'features'>('plans');
  const [mockUserId] = useState('test-user-123');
  const { plans, loading: plansLoading } = useSubscriptionPlans();
  const { subscription, plan, loading: subscriptionLoading } = useUserSubscription(mockUserId);

  // Mock data for testing
  const [mockPlan] = useState<SubscriptionPlan>({
    id: 'professional',
    name: 'professional',
    displayName: 'Professional',
    description: 'Perfect for growing teams',
    price: { monthly: 79, annual: 790 },
    features: ['Advanced analytics', 'API access', 'Custom workflows', 'Up to 50 users'],
    popular: true,
    maxUsers: 50,
    maxProjects: -1,
    storageLimit: 500,
    supportLevel: 'priority',
    createdAt: new Date(),
    updatedAt: new Date(),
    active: true
  });

  const [mockSubscription] = useState({
    id: 'sub-123',
    userId: 'test-user-123',
    planId: 'professional',
    status: 'active' as const,
    billingCycle: 'monthly' as const,
    currentPeriodStart: new Date(),
    currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    cancelAtPeriodEnd: false,
    createdAt: new Date(),
    updatedAt: new Date()
  });

  const handleInitializePlans = async () => {
    try {
      await seedSubscriptionPlans();
      window.location.reload(); // Refresh to show new plans
    } catch (error) {
      console.error('Error initializing plans:', error);
    }
  };

  const handleSetupUserMembership = async () => {
    try {
      await setupUserMembership('waqidis@gmail.com');
      alert('Successfully set up 90-day membership for waqidis@gmail.com!');
    } catch (error) {
      console.error('Error setting up membership:', error);
      alert(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handlePlanSelect = (plan: SubscriptionPlan, billingCycle: 'monthly' | 'annual') => {
    alert(`Selected: ${plan.displayName} (${billingCycle})\nThis would normally redirect to payment processing.`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <h1 className="text-3xl font-bold text-gray-900">
              Subscription System Test Page
            </h1>
            <p className="mt-2 text-gray-600">
              Test all subscription system components and functionality
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8 py-4">
            {[
              { key: 'plans', label: 'Subscription Plans', testId: 'nav-plans' },
              { key: 'status', label: 'Status Management', testId: 'nav-status' },
              { key: 'features', label: 'Feature Gates', testId: 'nav-features' },
              { key: 'admin', label: 'Admin Interface', testId: 'nav-admin' }
            ].map(nav => (
              <button
                key={nav.key}
                data-testid={nav.testId}
                onClick={() => setCurrentView(nav.key as any)}
                className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  currentView === nav.key
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {nav.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentView === 'plans' && (
          <div data-testid="plans-view">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Subscription Plans</h2>
              <div className="flex gap-2">
                <button
                  data-testid="initialize-plans-btn"
                  onClick={handleInitializePlans}
                  className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                >
                  Initialize Default Plans
                </button>
                <button
                  data-testid="setup-membership-btn"
                  onClick={handleSetupUserMembership}
                  className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
                >
                  Setup 90-day Membership (waqidis@gmail.com)
                </button>
              </div>
            </div>
            
            {plansLoading ? (
              <div data-testid="loading-plans" className="text-center py-8">Loading plans...</div>
            ) : plans.length === 0 ? (
              <div data-testid="no-plans" className="text-center py-8 text-gray-500">
                No subscription plans available. Click "Initialize Default Plans" to create them.
              </div>
            ) : (
              <SubscriptionPlansGrid
                onPlanSelect={handlePlanSelect}
                showTrialInfo={true}
                data-testid="subscription-plans-grid"
              />
            )}
          </div>
        )}

        {currentView === 'status' && (
          <div data-testid="status-view">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Subscription Status</h2>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-semibold mb-4">Current Status (Mock Data)</h3>
                <SubscriptionStatusCard
                  subscription={mockSubscription}
                  plan={mockPlan}
                  data-testid="subscription-status-card"
                />
              </div>
              
              <div>
                <h3 className="text-lg font-semibold mb-4">Status Information</h3>
                <div data-testid="subscription-info" className="bg-white p-6 border rounded-lg">
                  <dl className="space-y-3">
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Plan</dt>
                      <dd data-testid="current-plan" className="text-sm text-gray-900">{mockPlan.displayName}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Status</dt>
                      <dd data-testid="current-status" className="text-sm text-gray-900">
                        <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">
                          {mockSubscription.status}
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Billing Cycle</dt>
                      <dd data-testid="billing-cycle" className="text-sm text-gray-900">{mockSubscription.billingCycle}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Period End</dt>
                      <dd data-testid="period-end" className="text-sm text-gray-900">
                        {mockSubscription.currentPeriodEnd.toLocaleDateString()}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        )}

        {currentView === 'features' && (
          <div data-testid="features-view">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Feature Access Control</h2>
            
            <div className="space-y-8">
              <div>
                <h3 className="text-lg font-semibold mb-4">Feature Gates</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div data-testid="feature-gate-allowed">
                    <h4 className="font-medium mb-2">Allowed Feature (Advanced analytics)</h4>
                    <FeatureGate
                      featureName="Advanced analytics"
                      plan={mockPlan}
                      subscription={mockSubscription}
                    >
                      <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                        <div className="text-green-800">✅ Advanced Analytics Enabled</div>
                        <div className="text-green-600 text-sm mt-1">
                          This feature is available with your current plan.
                        </div>
                      </div>
                    </FeatureGate>
                  </div>

                  <div data-testid="feature-gate-blocked">
                    <h4 className="font-medium mb-2">Blocked Feature (Enterprise feature)</h4>
                    <FeatureGate
                      featureName="Enterprise feature"
                      plan={mockPlan}
                      subscription={mockSubscription}
                    >
                      <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                        <div className="text-green-800">✅ Enterprise Feature Enabled</div>
                      </div>
                    </FeatureGate>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-4">Limit Gates</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div data-testid="limit-gate-allowed">
                    <h4 className="font-medium mb-2">Under Limit (Projects: 15/50)</h4>
                    <LimitGate
                      currentCount={15}
                      limit={50}
                      resourceName="Projects"
                    >
                      <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                        <button className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">
                          Create New Project
                        </button>
                        <div className="text-blue-600 text-sm mt-2">
                          You can create 35 more projects
                        </div>
                      </div>
                    </LimitGate>
                  </div>

                  <div data-testid="limit-gate-blocked">
                    <h4 className="font-medium mb-2">At Limit (Users: 10/10)</h4>
                    <LimitGate
                      currentCount={10}
                      limit={10}
                      resourceName="Users"
                    >
                      <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                        <button className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">
                          Add Team Member
                        </button>
                      </div>
                    </LimitGate>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {currentView === 'admin' && (
          <div data-testid="admin-view">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Admin Interface</h2>
            <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg mb-6">
              <div className="text-yellow-800">
                <strong>Note:</strong> This is a demo of the admin interface. In production, this would require admin authentication and permissions.
              </div>
            </div>
            <AdminSubscriptionManager data-testid="admin-subscription-manager" />
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="bg-gray-100 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-gray-600">
            <p>Subscription System Test Environment</p>
            <p className="text-sm mt-1">
              This page demonstrates all subscription system components and functionality
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}