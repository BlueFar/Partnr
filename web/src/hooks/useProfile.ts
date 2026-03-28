'use client';

import { useState, useCallback } from 'react';
import { doc, updateDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from './useAuth';

interface ProfileData {
  displayName: string;
  username: string;
  website: string;
  discord: string;
  x: string;
  telegram: string;
  projectName: string;
  projectDescription: string;
  project_types: string[];
  blockchain_support: string[];
}

interface UseProfileReturn {
  updateProfile: (data: ProfileData) => Promise<{ success: boolean; error?: string }>;
  fetchProfile: () => Promise<{ success: boolean; data?: ProfileData; error?: string }>;
  isLoading: boolean;
  error: string | null;
}

export const useProfile = (): UseProfileReturn => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const updateProfile = useCallback(async (data: ProfileData) => {
    if (!user?.uid) {
      const errorMsg = 'User not authenticated';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    }

    setIsLoading(true);
    setError(null);

    try {
      const userDocRef = doc(db, 'users', user.uid);
      
      // Prepare profile data with proper structure
      const profileUpdate = {
        displayName: data.displayName || null,
        username: data.username || null,
        projectName: data.projectName || null,
        projectDescription: data.projectDescription || null,
        profile_details: {
          website: data.website || null
        },
        social_links: {
          discord: data.discord || null,
          x: data.x || null,
          telegram: data.telegram || null
        },
        project_types: data.project_types || [],
        blockchain_support: data.blockchain_support || [],
        updated_at: serverTimestamp()
      };

      // Remove null values to keep the document clean
      Object.keys(profileUpdate.social_links).forEach(key => {
        if (profileUpdate.social_links[key as keyof typeof profileUpdate.social_links] === null) {
          delete profileUpdate.social_links[key as keyof typeof profileUpdate.social_links];
        }
      });

      if (profileUpdate.profile_details.website === null) {
        delete profileUpdate.profile_details.website;
      }

      if (profileUpdate.projectName === null) {
        delete profileUpdate.projectName;
      }

      if (profileUpdate.projectDescription === null) {
        delete profileUpdate.projectDescription;
      }

      await updateDoc(userDocRef, profileUpdate);

      setIsLoading(false);
      return { success: true };
    } catch (err) {
      console.error('Profile update error:', err);
      
      let errorMessage = 'Failed to update profile';
      
      if (err instanceof Error) {
        // Handle specific Firebase errors
        if (err.message.includes('permission-denied')) {
          errorMessage = 'Permission denied. Please check your authentication.';
        } else if (err.message.includes('not-found')) {
          errorMessage = 'User profile not found. Please try logging out and back in.';
        } else if (err.message.includes('invalid-argument')) {
          errorMessage = 'Invalid profile data. Please check your inputs.';
        } else {
          errorMessage = err.message;
        }
      }

      setError(errorMessage);
      setIsLoading(false);
      return { success: false, error: errorMessage };
    }
  }, [user?.uid]);

  const fetchProfile = useCallback(async () => {
    if (!user?.uid) {
      const errorMsg = 'User not authenticated';
      setError(errorMsg);
      return { success: false, error: errorMsg };
    }

    setIsLoading(true);
    setError(null);

    try {
      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        const userData = userDoc.data();
        const profile: ProfileData = {
          displayName: userData.displayName || '',
          username: userData.username || '',
          website: userData.profile_details?.website || '',
          discord: userData.social_links?.discord || '',
          x: userData.social_links?.x || '',
          telegram: userData.social_links?.telegram || '',
          projectName: userData.projectName || '',
          projectDescription: userData.projectDescription || '',
          project_types: userData.project_types || [],
          blockchain_support: userData.blockchain_support || []
        };

        setIsLoading(false);
        return { success: true, data: profile };
      } else {
        const errorMsg = 'Profile not found';
        setError(errorMsg);
        setIsLoading(false);
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      console.error('Profile fetch error:', err);
      
      let errorMessage = 'Failed to fetch profile';
      if (err instanceof Error) {
        errorMessage = err.message;
      }

      setError(errorMessage);
      setIsLoading(false);
      return { success: false, error: errorMessage };
    }
  }, [user?.uid]);

  return {
    updateProfile,
    fetchProfile,
    isLoading,
    error
  };
};