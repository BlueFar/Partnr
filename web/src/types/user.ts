import { SubscriptionStatus } from './subscription';

export interface User {
  id: string; // Firebase Auth UID
  email: string;
  username?: string; // Optional unique username for login
  displayName?: string;
  photoURL?: string;
  emailVerified: boolean;
  
  // Profile information
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  company?: string;
  role?: string;
  
  // Subscription status (as defined in architecture)
  subscription_status: SubscriptionStatus;
  subscription_id?: string;
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
  
  // Settings
  preferences?: UserPreferences;
  notifications?: NotificationSettings;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  language: string;
  timezone: string;
  dateFormat: 'MM/dd/yyyy' | 'dd/MM/yyyy' | 'yyyy-MM-dd';
  emailNotifications: boolean;
}

export interface NotificationSettings {
  email: {
    marketing: boolean;
    productUpdates: boolean;
    securityAlerts: boolean;
    billing: boolean;
  };
  push: {
    enabled: boolean;
    mentions: boolean;
    updates: boolean;
  };
}

export interface UserProfile {
  id: string;
  email: string;
  username?: string;
  displayName?: string;
  firstName?: string;
  lastName?: string;
  photoURL?: string;
  company?: string;
  role?: string;
  subscription_status: SubscriptionStatus;
  subscription_id?: string;
  createdAt: Date;
  updatedAt: Date;
  
  // Project information
  projectName?: string;
  projectDescription?: string;
  
  // Banner image for post cards (Story 2.2 requirement)
  banner_image?: string;
  banner_fallback?: boolean;
  
  // Hovercard-specific fields
  profile_details?: {
    banner_url?: string;
    website?: string;
  };
  social_links?: {
    discord?: string;
    x?: string;
    telegram?: string;
  };
  project_types?: string[];
  blockchain_support?: string[];
}