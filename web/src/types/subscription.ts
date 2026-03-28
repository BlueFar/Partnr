export interface SubscriptionPlan {
  id: string;
  name: string;
  displayName: string;
  description: string;
  price: {
    monthly: number;
    annual: number;
  };
  features: string[];
  popular: boolean;
  trialDays?: number;
  stripePriceIdMonthly?: string;
  stripePriceIdAnnual?: string;
  maxUsers?: number;
  maxProjects?: number;
  storageLimit?: number; // in GB
  supportLevel: 'basic' | 'priority' | 'premium';
  createdAt: Date;
  updatedAt: Date;
  active: boolean;
}

export interface UserSubscription {
  id: string;
  userId: string;
  planId: string;
  status: 'trial' | 'active' | 'expired' | 'cancelled' | 'past_due';
  billingCycle: 'monthly' | 'annual';
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  trialStart?: Date;
  trialEnd?: Date;
  cancelAtPeriodEnd: boolean;
  cancelledAt?: Date;
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
  paymentMethodId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SubscriptionFeatureAccess {
  maxUsers: number;
  maxProjects: number;
  storageLimit: number;
  supportLevel: 'basic' | 'priority' | 'premium';
  features: string[];
}

export type SubscriptionStatus = 'trial' | 'active' | 'expired' | 'cancelled' | 'past_due';
export type BillingCycle = 'monthly' | 'annual';