import { SubscriptionPlansService } from '../services/subscriptionService';
import { SubscriptionPlan } from '../types/subscription';

export const DEFAULT_SUBSCRIPTION_PLANS: Omit<SubscriptionPlan, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    name: 'free_trial',
    displayName: '3-Month Free Trial',
    description: 'Try all premium features free for 3 months',
    price: {
      monthly: 0,
      annual: 0
    },
    features: [
      'Post Unlimited Campaigns',
      'See Advanced Campaign Insights',
      'Unlimited Direct Messaging',
      'Unlimited Network Requests',
      'Premium Badge & Profile Highlighting'
    ],
    popular: false,
    trialDays: 90,
    maxUsers: -1, // unlimited
    maxProjects: -1, // unlimited
    storageLimit: 100,
    supportLevel: 'basic',
    active: true
  },
  {
    name: 'starter',
    displayName: 'Starter',
    description: 'Perfect for small teams just getting started',
    price: {
      monthly: 29,
      annual: 290
    },
    features: [
      'Up to 10 users',
      'Up to 25 projects',
      '50GB storage',
      'Priority email support',
      'Basic integrations',
      'Team collaboration tools'
    ],
    popular: false,
    maxUsers: 10,
    maxProjects: 25,
    storageLimit: 50,
    supportLevel: 'priority',
    active: true
  },
  {
    name: 'professional',
    displayName: 'Professional',
    description: 'Most popular plan for growing teams',
    price: {
      monthly: 79,
      annual: 790
    },
    features: [
      'Up to 50 users',
      'Unlimited projects',
      '500GB storage',
      'Priority support',
      'Advanced integrations',
      'Custom workflows',
      'Advanced analytics',
      'API access'
    ],
    popular: true,
    maxUsers: 50,
    maxProjects: -1, // unlimited
    storageLimit: 500,
    supportLevel: 'priority',
    active: true
  },
  {
    name: 'enterprise',
    displayName: 'Enterprise',
    description: 'Advanced features for large organizations',
    price: {
      monthly: 199,
      annual: 1990
    },
    features: [
      'Unlimited users',
      'Unlimited projects',
      '2TB storage',
      '24/7 premium support',
      'All integrations',
      'Custom development',
      'Advanced security',
      'Dedicated account manager',
      'SLA guarantee',
      'On-premise deployment'
    ],
    popular: false,
    maxUsers: -1, // unlimited
    maxProjects: -1, // unlimited
    storageLimit: 2000,
    supportLevel: 'premium',
    active: true
  }
];

export async function seedSubscriptionPlans(): Promise<void> {
  try {
    console.log('Seeding subscription plans...');
    
    // Check if plans already exist
    const existingPlans = await SubscriptionPlansService.getAllPlans();
    if (existingPlans.length > 0) {
      console.log('Subscription plans already exist, skipping seed');
      return;
    }

    // Create all default plans
    for (const plan of DEFAULT_SUBSCRIPTION_PLANS) {
      const planId = await SubscriptionPlansService.createPlan(plan);
      console.log(`Created subscription plan: ${plan.displayName} (${planId})`);
    }

    console.log('Successfully seeded subscription plans!');
  } catch (error) {
    console.error('Error seeding subscription plans:', error);
    throw error;
  }
}