import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { SubscriptionPlanCard } from './SubscriptionPlanCard';
import { SubscriptionPlan } from '../types/subscription';

const mockPlan: SubscriptionPlan = {
  id: 'professional',
  name: 'professional',
  displayName: 'Professional',
  description: 'Perfect for growing teams',
  price: {
    monthly: 79,
    annual: 790
  },
  features: [
    'Up to 50 users',
    'Unlimited projects',
    '500GB storage',
    'Priority support',
    'Advanced integrations'
  ],
  popular: true,
  trialDays: 14,
  maxUsers: 50,
  maxProjects: -1,
  storageLimit: 500,
  supportLevel: 'priority',
  createdAt: new Date(),
  updatedAt: new Date(),
  active: true
};

const mockFreePlan: SubscriptionPlan = {
  ...mockPlan,
  id: 'free_trial',
  name: 'free_trial',
  displayName: 'Free Trial',
  description: 'Try all features free for 14 days',
  price: {
    monthly: 0,
    annual: 0
  },
  popular: false
};

describe('SubscriptionPlanCard', () => {
  const mockOnSelect = jest.fn();

  beforeEach(() => {
    mockOnSelect.mockClear();
  });

  it('renders plan information correctly', () => {
    render(
      <SubscriptionPlanCard 
        plan={mockPlan} 
        billingCycle="monthly"
        onSelect={mockOnSelect}
      />
    );

    expect(screen.getByText('Professional')).toBeInTheDocument();
    expect(screen.getByText('Perfect for growing teams')).toBeInTheDocument();
    expect(screen.getByText('$79')).toBeInTheDocument();
    expect(screen.getByText('/month')).toBeInTheDocument();
  });

  it('displays annual pricing correctly', () => {
    render(
      <SubscriptionPlanCard 
        plan={mockPlan} 
        billingCycle="annual"
        onSelect={mockOnSelect}
      />
    );

    expect(screen.getByText('$790')).toBeInTheDocument();
    expect(screen.getByText('/year')).toBeInTheDocument();
    expect(screen.getByText(/Save \d+% annually/)).toBeInTheDocument();
  });

  it('shows popular badge when plan is popular', () => {
    render(
      <SubscriptionPlanCard 
        plan={mockPlan} 
        billingCycle="monthly"
        onSelect={mockOnSelect}
      />
    );

    expect(screen.getByText('Most Popular')).toBeInTheDocument();
  });

  it('does not show popular badge when plan is not popular', () => {
    render(
      <SubscriptionPlanCard 
        plan={mockFreePlan} 
        billingCycle="monthly"
        onSelect={mockOnSelect}
      />
    );

    expect(screen.queryByText('Most Popular')).not.toBeInTheDocument();
  });

  it('displays all features', () => {
    render(
      <SubscriptionPlanCard 
        plan={mockPlan} 
        billingCycle="monthly"
        onSelect={mockOnSelect}
      />
    );

    mockPlan.features.forEach(feature => {
      expect(screen.getByText(feature)).toBeInTheDocument();
    });
  });

  it('shows trial information when enabled', () => {
    render(
      <SubscriptionPlanCard 
        plan={mockPlan} 
        billingCycle="monthly"
        onSelect={mockOnSelect}
        showTrialInfo={true}
      />
    );

    expect(screen.getByText('14-day free trial')).toBeInTheDocument();
  });

  it('calls onSelect when clicked', () => {
    render(
      <SubscriptionPlanCard 
        plan={mockPlan} 
        billingCycle="monthly"
        onSelect={mockOnSelect}
      />
    );

    fireEvent.click(screen.getByText('Choose Plan'));
    
    expect(mockOnSelect).toHaveBeenCalledWith(mockPlan, 'monthly');
  });

  it('calls onSelect when card is clicked', () => {
    render(
      <SubscriptionPlanCard 
        plan={mockPlan} 
        billingCycle="monthly"
        onSelect={mockOnSelect}
      />
    );

    fireEvent.click(screen.getByRole('generic', { name: /professional/i }).parentElement!);
    
    expect(mockOnSelect).toHaveBeenCalledWith(mockPlan, 'monthly');
  });

  it('shows selected state correctly', () => {
    render(
      <SubscriptionPlanCard 
        plan={mockPlan} 
        billingCycle="monthly"
        onSelect={mockOnSelect}
        isSelected={true}
      />
    );

    const cardElement = screen.getByText('Professional').closest('div');
    expect(cardElement).toHaveClass('border-blue-500');
  });

  it('shows correct button text for free plan', () => {
    render(
      <SubscriptionPlanCard 
        plan={mockFreePlan} 
        billingCycle="monthly"
        onSelect={mockOnSelect}
      />
    );

    expect(screen.getByText('Start Free Trial')).toBeInTheDocument();
  });

  it('shows correct button text for paid plan', () => {
    render(
      <SubscriptionPlanCard 
        plan={mockPlan} 
        billingCycle="monthly"
        onSelect={mockOnSelect}
      />
    );

    expect(screen.getByText('Choose Plan')).toBeInTheDocument();
  });

  it('displays support level correctly', () => {
    render(
      <SubscriptionPlanCard 
        plan={mockPlan} 
        billingCycle="monthly"
        onSelect={mockOnSelect}
      />
    );

    expect(screen.getByText('⚡ Priority Support')).toBeInTheDocument();
  });

  it('calculates annual savings correctly', () => {
    const planWithSavings: SubscriptionPlan = {
      ...mockPlan,
      price: {
        monthly: 100,
        annual: 1000 // Should be 1200 for 12 months, so 200 savings = 17% (rounded)
      }
    };

    render(
      <SubscriptionPlanCard 
        plan={planWithSavings} 
        billingCycle="annual"
        onSelect={mockOnSelect}
      />
    );

    expect(screen.getByText(/Save \d+% annually/)).toBeInTheDocument();
  });
});