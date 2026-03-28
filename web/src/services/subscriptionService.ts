import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  Timestamp
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { SubscriptionPlan, UserSubscription } from '../types/subscription';

const SUBSCRIPTION_PLANS_COLLECTION = 'subscription_plans';
const USER_SUBSCRIPTIONS_COLLECTION = 'user_subscriptions';

// Subscription Plans Service
export class SubscriptionPlansService {
  static async getAllPlans(): Promise<SubscriptionPlan[]> {
    try {
      const plansRef = collection(db, SUBSCRIPTION_PLANS_COLLECTION);
      const q = query(plansRef, where('active', '==', true));
      const snapshot = await getDocs(q);
      
      const plans = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date()
      })) as SubscriptionPlan[];

      // Sort in memory instead of using orderBy to avoid index requirement
      return plans.sort((a, b) => a.price.monthly - b.price.monthly);
    } catch (error) {
      console.error('Error fetching subscription plans:', error);
      throw new Error('Failed to fetch subscription plans');
    }
  }

  static async getPlanById(planId: string): Promise<SubscriptionPlan | null> {
    try {
      const planRef = doc(db, SUBSCRIPTION_PLANS_COLLECTION, planId);
      const snapshot = await getDoc(planRef);
      
      if (!snapshot.exists()) {
        return null;
      }

      return {
        id: snapshot.id,
        ...snapshot.data(),
        createdAt: snapshot.data().createdAt?.toDate() || new Date(),
        updatedAt: snapshot.data().updatedAt?.toDate() || new Date()
      } as SubscriptionPlan;
    } catch (error) {
      console.error('Error fetching subscription plan:', error);
      throw new Error('Failed to fetch subscription plan');
    }
  }

  static async createPlan(plan: Omit<SubscriptionPlan, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const plansRef = collection(db, SUBSCRIPTION_PLANS_COLLECTION);
      const now = Timestamp.now();
      
      const docRef = await addDoc(plansRef, {
        ...plan,
        createdAt: now,
        updatedAt: now
      });

      return docRef.id;
    } catch (error) {
      console.error('Error creating subscription plan:', error);
      throw new Error('Failed to create subscription plan');
    }
  }

  static async updatePlan(planId: string, updates: Partial<SubscriptionPlan>): Promise<void> {
    try {
      const planRef = doc(db, SUBSCRIPTION_PLANS_COLLECTION, planId);
      await updateDoc(planRef, {
        ...updates,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Error updating subscription plan:', error);
      throw new Error('Failed to update subscription plan');
    }
  }

  static async deletePlan(planId: string): Promise<void> {
    try {
      const planRef = doc(db, SUBSCRIPTION_PLANS_COLLECTION, planId);
      await deleteDoc(planRef);
    } catch (error) {
      console.error('Error deleting subscription plan:', error);
      throw new Error('Failed to delete subscription plan');
    }
  }
}

// User Subscriptions Service
export class UserSubscriptionService {
  static async getUserSubscription(userId: string): Promise<UserSubscription | null> {
    try {
      const subscriptionsRef = collection(db, USER_SUBSCRIPTIONS_COLLECTION);
      const q = query(subscriptionsRef, where('userId', '==', userId), limit(1));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        return null;
      }

      const doc = snapshot.docs[0];
      return {
        id: doc.id,
        ...doc.data(),
        currentPeriodStart: doc.data().currentPeriodStart?.toDate() || new Date(),
        currentPeriodEnd: doc.data().currentPeriodEnd?.toDate() || new Date(),
        trialStart: doc.data().trialStart?.toDate(),
        trialEnd: doc.data().trialEnd?.toDate(),
        cancelledAt: doc.data().cancelledAt?.toDate(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date()
      } as UserSubscription;
    } catch (error) {
      console.error('Error fetching user subscription:', error);
      throw new Error('Failed to fetch user subscription');
    }
  }

  static async createUserSubscription(subscription: Omit<UserSubscription, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    try {
      const subscriptionsRef = collection(db, USER_SUBSCRIPTIONS_COLLECTION);
      const now = Timestamp.now();
      
      // Prepare data with proper null handling for Firestore
      const subscriptionData: any = {
        userId: subscription.userId,
        planId: subscription.planId,
        status: subscription.status,
        billingCycle: subscription.billingCycle,
        currentPeriodStart: Timestamp.fromDate(subscription.currentPeriodStart),
        currentPeriodEnd: Timestamp.fromDate(subscription.currentPeriodEnd),
        cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
        createdAt: now,
        updatedAt: now
      };

      // Only add optional fields if they exist (not undefined)
      if (subscription.trialStart) {
        subscriptionData.trialStart = Timestamp.fromDate(subscription.trialStart);
      }
      if (subscription.trialEnd) {
        subscriptionData.trialEnd = Timestamp.fromDate(subscription.trialEnd);
      }
      if (subscription.cancelledAt) {
        subscriptionData.cancelledAt = Timestamp.fromDate(subscription.cancelledAt);
      }
      if (subscription.stripeSubscriptionId) {
        subscriptionData.stripeSubscriptionId = subscription.stripeSubscriptionId;
      }
      if (subscription.stripeCustomerId) {
        subscriptionData.stripeCustomerId = subscription.stripeCustomerId;
      }
      if (subscription.paymentMethodId) {
        subscriptionData.paymentMethodId = subscription.paymentMethodId;
      }

      const docRef = await addDoc(subscriptionsRef, subscriptionData);

      return docRef.id;
    } catch (error) {
      console.error('Error creating user subscription:', error);
      throw new Error('Failed to create user subscription');
    }
  }

  static async updateUserSubscription(subscriptionId: string, updates: Partial<UserSubscription>): Promise<void> {
    try {
      const subscriptionRef = doc(db, USER_SUBSCRIPTIONS_COLLECTION, subscriptionId);
      const updateData: any = { ...updates, updatedAt: Timestamp.now() };

      // Convert Date objects to Timestamps
      if (updates.currentPeriodStart) {
        updateData.currentPeriodStart = Timestamp.fromDate(updates.currentPeriodStart);
      }
      if (updates.currentPeriodEnd) {
        updateData.currentPeriodEnd = Timestamp.fromDate(updates.currentPeriodEnd);
      }
      if (updates.trialStart) {
        updateData.trialStart = Timestamp.fromDate(updates.trialStart);
      }
      if (updates.trialEnd) {
        updateData.trialEnd = Timestamp.fromDate(updates.trialEnd);
      }
      if (updates.cancelledAt) {
        updateData.cancelledAt = Timestamp.fromDate(updates.cancelledAt);
      }

      await updateDoc(subscriptionRef, updateData);
    } catch (error) {
      console.error('Error updating user subscription:', error);
      throw new Error('Failed to update user subscription');
    }
  }

  static subscribeToUserSubscription(
    userId: string, 
    callback: (subscription: UserSubscription | null) => void
  ): () => void {
    const subscriptionsRef = collection(db, USER_SUBSCRIPTIONS_COLLECTION);
    const q = query(subscriptionsRef, where('userId', '==', userId), limit(1));
    
    return onSnapshot(q, (snapshot) => {
      if (snapshot.empty) {
        callback(null);
        return;
      }

      const doc = snapshot.docs[0];
      const subscription: UserSubscription = {
        id: doc.id,
        ...doc.data(),
        currentPeriodStart: doc.data().currentPeriodStart?.toDate() || new Date(),
        currentPeriodEnd: doc.data().currentPeriodEnd?.toDate() || new Date(),
        trialStart: doc.data().trialStart?.toDate(),
        trialEnd: doc.data().trialEnd?.toDate(),
        cancelledAt: doc.data().cancelledAt?.toDate(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        updatedAt: doc.data().updatedAt?.toDate() || new Date()
      } as UserSubscription;

      callback(subscription);
    }, (error) => {
      console.error('Error subscribing to user subscription:', error);
      callback(null);
    });
  }
}