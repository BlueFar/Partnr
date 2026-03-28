import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { FeatureGate, LimitGate, SubscriptionExpiredGate } from './FeatureGate';
import { SubscriptionPlan, UserSubscription } from '../types/subscription';

const mockPlan: SubscriptionPlan = {
  id: 'professional',
  name: 'professional',
  displayName: 'Professional',
  description: 'Perfect for growing teams',
  price: { monthly: 79, annual: 790 },
  features: ['Advanced analytics', 'API access', 'Custom workflows'],
  popular: true,
  maxUsers: 50,
  maxProjects: -1,
  storageLimit: 500,
  supportLevel: 'priority',
  createdAt: new Date(),
  updatedAt: new Date(),
  active: true
};

const mockActiveSubscription: UserSubscription = {
  id: 'sub-123',
  userId: 'user-123',
  planId: 'professional',
  status: 'active',
  billingCycle: 'monthly',
  currentPeriodStart: new Date('2025-01-01'),
  currentPeriodEnd: new Date('2025-02-01'),
  cancelAtPeriodEnd: false,
  createdAt: new Date(),
  updatedAt: new Date()
};

const mockExpiredSubscription: UserSubscription = {
  ...mockActiveSubscription,
  status: 'expired',
  currentPeriodEnd: new Date('2024-12-01')
};

// Mock window.location.href
delete (window as any).location;
window.location = { ...window.location, href: '' };

describe('FeatureGate', () => {
  afterEach(() => {
    window.location.href = '';
  });

  it('renders children when user has feature access', () => {
    render(
      <FeatureGate
        featureName="Advanced analytics"
        plan={mockPlan}
        subscription={mockActiveSubscription}
      >
        <div>Protected Content</div>
      </FeatureGate>
    );

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('renders upgrade prompt when user lacks feature access', () => {
    render(
      <FeatureGate
        featureName="Non-existent feature"
        plan={mockPlan}
        subscription={mockActiveSubscription}
      >
        <div>Protected Content</div>
      </FeatureGate>
    );

    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    expect(screen.getByText('Premium Feature')).toBeInTheDocument();
    expect(screen.getByText('"Non-existent feature" requires a paid subscription. Upgrade your plan to unlock this feature.')).toBeInTheDocument();
    expect(screen.getByText('Upgrade Plan')).toBeInTheDocument();
  });

  it('renders fallback when provided and user lacks access', () => {
    render(
      <FeatureGate
        featureName="Non-existent feature"
        plan={mockPlan}
        subscription={mockActiveSubscription}
        fallback={<div>Custom Fallback</div>}
      >
        <div>Protected Content</div>
      </FeatureGate>
    );

    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    expect(screen.getByText('Custom Fallback')).toBeInTheDocument();
    expect(screen.queryByText('Premium Feature')).not.toBeInTheDocument();
  });

  it('renders nothing when upgradePrompt is false and user lacks access', () => {
    const { container } = render(
      <FeatureGate
        featureName="Non-existent feature"
        plan={mockPlan}
        subscription={mockActiveSubscription}
        upgradePrompt={false}
      >
        <div>Protected Content</div>
      </FeatureGate>
    );

    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    expect(container.firstChild).toBeNull();
  });

  it('navigates to subscription page when upgrade button is clicked', () => {
    render(
      <FeatureGate
        featureName="Non-existent feature"
        plan={mockPlan}
        subscription={mockActiveSubscription}
      >
        <div>Protected Content</div>
      </FeatureGate>
    );

    fireEvent.click(screen.getByText('Upgrade Plan'));
    expect(window.location.href).toBe('/subscription');
  });

  it('blocks access for expired subscription', () => {
    render(
      <FeatureGate
        featureName="Advanced analytics"
        plan={mockPlan}
        subscription={mockExpiredSubscription}
      >
        <div>Protected Content</div>
      </FeatureGate>
    );

    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    expect(screen.getByText('Premium Feature')).toBeInTheDocument();
  });
});

describe('LimitGate', () => {
  afterEach(() => {
    window.location.href = '';
  });

  it('renders children when under limit', () => {
    render(
      <LimitGate
        currentCount={5}
        limit={10}
        resourceName="Projects"
      >
        <div>Create Project Button</div>
      </LimitGate>
    );

    expect(screen.getByText('Create Project Button')).toBeInTheDocument();
  });

  it('renders children when limit is unlimited (-1)', () => {
    render(
      <LimitGate
        currentCount={1000}
        limit={-1}
        resourceName="Projects"
      >
        <div>Create Project Button</div>
      </LimitGate>
    );

    expect(screen.getByText('Create Project Button')).toBeInTheDocument();
  });

  it('renders limit reached message when at limit', () => {
    render(
      <LimitGate
        currentCount={10}
        limit={10}
        resourceName="Projects"
      >
        <div>Create Project Button</div>
      </LimitGate>
    );

    expect(screen.queryByText('Create Project Button')).not.toBeInTheDocument();
    expect(screen.getByText('Projects Limit Reached')).toBeInTheDocument();
    expect(screen.getByText("You've reached your limit of 10 projects. Upgrade your plan to add more.")).toBeInTheDocument();
  });

  it('renders fallback when provided and at limit', () => {
    render(
      <LimitGate
        currentCount={10}
        limit={10}
        resourceName="Projects"
        fallback={<div>Custom Limit Message</div>}
      >
        <div>Create Project Button</div>
      </LimitGate>
    );

    expect(screen.queryByText('Create Project Button')).not.toBeInTheDocument();
    expect(screen.getByText('Custom Limit Message')).toBeInTheDocument();
    expect(screen.queryByText('Projects Limit Reached')).not.toBeInTheDocument();
  });

  it('navigates to subscription page when upgrade button is clicked', () => {
    render(
      <LimitGate
        currentCount={10}
        limit={10}
        resourceName="Projects"
      >
        <div>Create Project Button</div>
      </LimitGate>
    );

    fireEvent.click(screen.getByText('Upgrade Plan'));
    expect(window.location.href).toBe('/subscription');
  });
});

describe('SubscriptionExpiredGate', () => {
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2025-01-10'));
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  afterEach(() => {
    window.location.href = '';
  });

  it('renders children for active subscription', () => {
    render(
      <SubscriptionExpiredGate subscription={mockActiveSubscription}>
        <div>App Content</div>
      </SubscriptionExpiredGate>
    );

    expect(screen.getByText('App Content')).toBeInTheDocument();
  });

  it('renders no subscription message when subscription is null', () => {
    render(
      <SubscriptionExpiredGate subscription={null}>
        <div>App Content</div>
      </SubscriptionExpiredGate>
    );

    expect(screen.queryByText('App Content')).not.toBeInTheDocument();
    expect(screen.getByText('No Active Subscription')).toBeInTheDocument();
    expect(screen.getByText("You don't have an active subscription. Start with a free trial to access all features.")).toBeInTheDocument();
  });

  it('renders grace period message for recently expired subscription', () => {
    // Subscription expired 2 days ago (within 7-day grace period)
    const recentlyExpiredSub = {
      ...mockExpiredSubscription,
      currentPeriodEnd: new Date('2025-01-08') // 2 days ago
    };

    render(
      <SubscriptionExpiredGate subscription={recentlyExpiredSub} gracePeriodDays={7}>
        <div>App Content</div>
      </SubscriptionExpiredGate>
    );

    expect(screen.getByText('App Content')).toBeInTheDocument();
    expect(screen.getByText('Subscription Expired - Grace Period')).toBeInTheDocument();
    expect(screen.getByText('Renew within 5 days to avoid losing access')).toBeInTheDocument();
  });

  it('renders expired message for subscription past grace period', () => {
    // Subscription expired 10 days ago (past 7-day grace period)
    const longExpiredSub = {
      ...mockExpiredSubscription,
      currentPeriodEnd: new Date('2024-12-31') // 10 days ago
    };

    render(
      <SubscriptionExpiredGate subscription={longExpiredSub} gracePeriodDays={7}>
        <div>App Content</div>
      </SubscriptionExpiredGate>
    );

    expect(screen.queryByText('App Content')).not.toBeInTheDocument();
    expect(screen.getByText('Subscription Expired')).toBeInTheDocument();
    expect(screen.getByText('Your subscription expired 10 days ago. Please renew to continue accessing your data and features.')).toBeInTheDocument();
    expect(screen.getByText('Renew Subscription')).toBeInTheDocument();
    expect(screen.getByText('Export Data')).toBeInTheDocument();
  });

  it('handles trial subscription correctly', () => {
    const expiredTrialSub = {
      ...mockActiveSubscription,
      status: 'trial' as const,
      trialStart: new Date('2025-01-01'),
      trialEnd: new Date('2025-01-08') // 2 days ago
    };

    render(
      <SubscriptionExpiredGate subscription={expiredTrialSub} gracePeriodDays={7}>
        <div>App Content</div>
      </SubscriptionExpiredGate>
    );

    expect(screen.getByText('App Content')).toBeInTheDocument();
    expect(screen.getByText('Subscription Expired - Grace Period')).toBeInTheDocument();
  });

  it('navigates correctly when buttons are clicked', () => {
    const longExpiredSub = {
      ...mockExpiredSubscription,
      currentPeriodEnd: new Date('2024-12-31')
    };

    render(
      <SubscriptionExpiredGate subscription={longExpiredSub}>
        <div>App Content</div>
      </SubscriptionExpiredGate>
    );

    fireEvent.click(screen.getByText('Renew Subscription'));
    expect(window.location.href).toBe('/subscription');

    window.location.href = '';

    fireEvent.click(screen.getByText('Export Data'));
    expect(window.location.href).toBe('/account/export');
  });
});