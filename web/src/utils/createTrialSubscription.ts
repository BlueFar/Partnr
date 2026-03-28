import { UserSubscriptionService, SubscriptionPlansService } from '../services/subscriptionService';
import { UserService } from '../services/userService';
import { UserSubscription } from '../types/subscription';

/**
 * Creates a 3-month trial subscription for a new user
 * @param userId - The Firebase Auth user ID
 * @param email - The user's email address
 * @returns Promise<void>
 */
export async function createTrialSubscription(userId: string, email: string): Promise<void> {
  try {
    console.log(`Creating trial subscription for user: ${email} (${userId})`);

    // Get all plans and find the trial plan
    const plans = await SubscriptionPlansService.getAllPlans();
    let trialPlan = plans.find(plan => plan.name === 'free_trial');

    // If no trial plan exists, create one
    if (!trialPlan) {
      console.log('No trial plan found, creating default trial plan...');
      const trialPlanId = await SubscriptionPlansService.createPlan({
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
        trialDays: 90, // 3 months = 90 days
        maxUsers: -1, // unlimited
        maxProjects: -1, // unlimited
        storageLimit: 100, // 100GB
        supportLevel: 'basic',
        active: true
      });

      trialPlan = await SubscriptionPlansService.getPlanById(trialPlanId);
      if (!trialPlan) {
        throw new Error('Failed to create or retrieve trial plan');
      }
    }

    // Calculate trial dates
    const now = new Date();
    const trialEnd = new Date(now);
    trialEnd.setDate(trialEnd.getDate() + 90); // 3 months = 90 days

    // Create the user subscription
    const subscription: Omit<UserSubscription, 'id' | 'createdAt' | 'updatedAt'> = {
      userId: userId,
      planId: trialPlan.id,
      status: 'trial',
      billingCycle: 'monthly',
      currentPeriodStart: now,
      currentPeriodEnd: trialEnd,
      trialStart: now,
      trialEnd: trialEnd,
      cancelAtPeriodEnd: false
    };

    const subscriptionId = await UserSubscriptionService.createUserSubscription(subscription);
    console.log(`Created trial subscription: ${subscriptionId}`);

    // Update user profile with trial status and subscription ID
    await UserService.updateUserProfile(userId, {
      subscription_status: 'trial',
      subscription_id: subscriptionId
    });

    console.log(`Successfully created trial subscription for user ${email}`);
  } catch (error) {
    console.error('Error creating trial subscription:', error);
    throw new Error(`Failed to create trial subscription: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}