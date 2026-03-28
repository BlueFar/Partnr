import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  onSnapshot,
  Timestamp,
  collection,
  query,
  where,
  getDocs
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { User, UserProfile } from '../types/user';
import { SubscriptionStatus } from '../types/subscription';

const USERS_COLLECTION = 'users';

export class UserService {
  static async getUserProfile(userId: string): Promise<UserProfile | null> {
    try {
      const userRef = doc(db, USERS_COLLECTION, userId);
      const userDoc = await getDoc(userRef);
      
      if (!userDoc.exists()) {
        return null;
      }

      const data = userDoc.data();
      return {
        id: userDoc.id,
        email: data.email || '',
        username: data.username,
        displayName: data.displayName,
        firstName: data.firstName,
        lastName: data.lastName,
        photoURL: data.photoURL,
        company: data.company,
        role: data.role,
        subscription_status: data.subscription_status || 'trial',
        subscription_id: data.subscription_id,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
        
        // Project information
        projectName: data.projectName,
        projectDescription: data.projectDescription,
        
        // Hovercard-specific fields
        profile_details: data.profile_details,
        social_links: data.social_links,
        project_types: data.project_types,
        blockchain_support: data.blockchain_support
      };
    } catch (error) {
      console.error('Error fetching user profile:', error);
      throw new Error('Failed to fetch user profile');
    }
  }

  static async createUserProfile(
    userId: string, 
    profileData: Omit<User, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<void> {
    try {
      const userRef = doc(db, USERS_COLLECTION, userId);
      const now = Timestamp.now();
      
      await setDoc(userRef, {
        ...profileData,
        createdAt: now,
        updatedAt: now
      });
    } catch (error) {
      console.error('Error creating user profile:', error);
      throw new Error('Failed to create user profile');
    }
  }

  static async updateUserProfile(
    userId: string, 
    updates: Partial<User>
  ): Promise<void> {
    try {
      const userRef = doc(db, USERS_COLLECTION, userId);
      await updateDoc(userRef, {
        ...updates,
        updatedAt: Timestamp.now()
      });
    } catch (error) {
      console.error('Error updating user profile:', error);
      throw new Error('Failed to update user profile');
    }
  }

  static async updateSubscriptionStatus(
    userId: string, 
    status: SubscriptionStatus,
    subscriptionId?: string
  ): Promise<void> {
    try {
      const userRef = doc(db, USERS_COLLECTION, userId);
      const updateData: any = {
        subscription_status: status,
        updatedAt: Timestamp.now()
      };

      if (subscriptionId !== undefined) {
        updateData.subscription_id = subscriptionId;
      }

      await updateDoc(userRef, updateData);
    } catch (error) {
      console.error('Error updating subscription status:', error);
      throw new Error('Failed to update subscription status');
    }
  }

  static async getUserSubscriptionStatus(userId: string): Promise<SubscriptionStatus> {
    try {
      const userRef = doc(db, USERS_COLLECTION, userId);
      const userDoc = await getDoc(userRef);
      
      if (!userDoc.exists()) {
        return 'trial'; // Default status for new users
      }

      return userDoc.data().subscription_status || 'trial';
    } catch (error) {
      console.error('Error fetching user subscription status:', error);
      throw new Error('Failed to fetch subscription status');
    }
  }

  static subscribeToUserProfile(
    userId: string, 
    callback: (profile: UserProfile | null) => void
  ): () => void {
    const userRef = doc(db, USERS_COLLECTION, userId);
    
    return onSnapshot(userRef, (doc) => {
      if (!doc.exists()) {
        callback(null);
        return;
      }

      const data = doc.data();
      const profile: UserProfile = {
        id: doc.id,
        email: data.email || '',
        username: data.username,
        displayName: data.displayName,
        firstName: data.firstName,
        lastName: data.lastName,
        photoURL: data.photoURL,
        company: data.company,
        role: data.role,
        subscription_status: data.subscription_status || 'trial',
        subscription_id: data.subscription_id,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
        
        // Project information
        projectName: data.projectName,
        projectDescription: data.projectDescription,
        
        // Hovercard-specific fields
        profile_details: data.profile_details,
        social_links: data.social_links,
        project_types: data.project_types,
        blockchain_support: data.blockchain_support
      };

      callback(profile);
    }, (error) => {
      console.error('Error subscribing to user profile:', error);
      callback(null);
    });
  }

  static subscribeToUserSubscriptionStatus(
    userId: string,
    callback: (status: SubscriptionStatus) => void
  ): () => void {
    const userRef = doc(db, USERS_COLLECTION, userId);
    
    return onSnapshot(userRef, (doc) => {
      if (!doc.exists()) {
        callback('trial');
        return;
      }

      const status = doc.data().subscription_status || 'trial';
      callback(status);
    }, (error) => {
      console.error('Error subscribing to subscription status:', error);
      callback('trial');
    });
  }

  // Get user subscription
  static async getUserSubscription(userId: string) {
    // Import here to avoid circular dependency
    const { UserSubscriptionService } = await import('./subscriptionService');
    return await UserSubscriptionService.getUserSubscription(userId);
  }

  // Get user by username
  static async getUserByUsername(username: string): Promise<{ uid: string; email: string } | null> {
    try {
      const usersRef = collection(db, USERS_COLLECTION);
      const q = query(usersRef, where('username', '==', username));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        return null;
      }
      
      const userDoc = snapshot.docs[0];
      const userData = userDoc.data();
      
      return {
        uid: userDoc.id,
        email: userData.email
      };
    } catch (error) {
      console.error('Error fetching user by username:', error);
      throw new Error('Failed to fetch user by username');
    }
  }

  // Admin functions
  static async getUsersBySubscriptionStatus(status: SubscriptionStatus): Promise<UserProfile[]> {
    try {
      const usersRef = collection(db, USERS_COLLECTION);
      const q = query(usersRef, where('subscription_status', '==', status));
      const snapshot = await getDocs(q);
      
      return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          email: data.email || '',
          username: data.username,
          displayName: data.displayName,
          firstName: data.firstName,
          lastName: data.lastName,
          photoURL: data.photoURL,
          company: data.company,
          role: data.role,
          subscription_status: data.subscription_status || 'trial',
          subscription_id: data.subscription_id,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || new Date(),
          
          // Project information
          projectName: data.projectName,
          projectDescription: data.projectDescription,
          
          // Hovercard-specific fields
          profile_details: data.profile_details,
          social_links: data.social_links,
          project_types: data.project_types,
          blockchain_support: data.blockchain_support
        };
      });
    } catch (error) {
      console.error('Error fetching users by subscription status:', error);
      throw new Error('Failed to fetch users by subscription status');
    }
  }
}