import { UserSubscriptionService, SubscriptionPlansService } from '../services/subscriptionService';
import { UserService } from '../services/userService';
import { UserSubscription } from '../types/subscription';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';

/**
 * Sets up a 90-day membership for a specific user by email
 * @param email - The user's email address
 * @returns Promise<void>
 */
export async function setupUserMembership(email: string): Promise<void> {
  try {
    console.log(`Setting up 90-day membership for user: ${email}`);

    // First, find the user by email
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('email', '==', email));
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      throw new Error(`User with email ${email} not found`);
    }

    const userDoc = snapshot.docs[0];
    const userId = userDoc.id;
    const userData = userDoc.data();

    console.log(`Found user: ${userData.displayName || 'No name'} (${userId})`);

    // Get all plans and find or create a professional plan
    const plans = await SubscriptionPlansService.getAllPlans();
    let professionalPlan = plans.find(plan => plan.name === 'professional');

    // If no professional plan exists, create one
    if (!professionalPlan) {
      console.log('No professional plan found, creating one...');
      const planId = await SubscriptionPlansService.createPlan({
        name: 'professional',
        displayName: 'Professional',
        description: 'Most popular plan for growing teams',
        price: {
          monthly: 79,
          annual: 790
        },
        features: [
          'Post Unlimited Campaigns',
          'See Advanced Campaign Insights',
          'Unlimited Direct Messaging',
          'Unlimited Network Requests',
          'Premium Badge & Profile Highlighting',
          'Advanced Analytics',
          'Custom Workflows',
          'API Access'
        ],
        popular: true,
        maxUsers: 50,
        maxProjects: -1, // unlimited
        storageLimit: 500,
        supportLevel: 'priority',
        active: true
      });

      professionalPlan = await SubscriptionPlansService.getPlanById(planId);
      if (!professionalPlan) {
        throw new Error('Failed to create or retrieve professional plan');
      }
    }

    // Check if user already has a subscription
    const existingSubscription = await UserSubscriptionService.getUserSubscription(userId);

    // Calculate membership dates
    const now = new Date();
    const membershipEnd = new Date(now);
    membershipEnd.setDate(membershipEnd.getDate() + 90); // 90 days from now

    if (existingSubscription) {
      // Update existing subscription
      console.log(`Updating existing subscription: ${existingSubscription.id}`);
      await UserSubscriptionService.updateUserSubscription(existingSubscription.id, {
        planId: professionalPlan.id,
        status: 'active',
        billingCycle: 'monthly',
        currentPeriodStart: now,
        currentPeriodEnd: membershipEnd,
        cancelAtPeriodEnd: false
      });

      // Update user profile
      await UserService.updateUserProfile(userId, {
        subscription_status: 'active',
        subscription_id: existingSubscription.id
      });

      console.log(`Updated existing subscription for user ${email}`);
    } else {
      // Create new subscription
      const subscription: Omit<UserSubscription, 'id' | 'createdAt' | 'updatedAt'> = {
        userId: userId,
        planId: professionalPlan.id,
        status: 'active',
        billingCycle: 'monthly',
        currentPeriodStart: now,
        currentPeriodEnd: membershipEnd,
        cancelAtPeriodEnd: false
      };

      const subscriptionId = await UserSubscriptionService.createUserSubscription(subscription);
      console.log(`Created new subscription: ${subscriptionId}`);

      // Update user profile
      await UserService.updateUserProfile(userId, {
        subscription_status: 'active',
        subscription_id: subscriptionId
      });

      console.log(`Created new subscription for user ${email}`);
    }

    console.log(`Successfully set up 90-day Professional membership for ${email}`);
    console.log(`Membership valid until: ${membershipEnd.toLocaleDateString()}`);

  } catch (error) {
    console.error('Error setting up user membership:', error);
    throw new Error(`Failed to set up membership: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}