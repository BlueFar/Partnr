'use client';

import React, { useState, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import ProfileForm from '@/components/specific/ProfileForm';
import { ChevronLeft, Home, Loader2, CheckCircle, AlertTriangle } from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';

// Define the structure for the form data we expect to handle.
// This aligns with the Firestore data structure.
type ProfileFormData = {
  profile_details: {
    bio: string;
    website: string;
  };
  social_links: {
    discord: string;
    x: string;
    telegram: string;
  };
};

// Legacy interface for backward compatibility
interface LegacyProfileFormData {
  bio: string;
  website: string;
  discord: string;
  x: string;
  telegram: string;
}

/**
 * A skeleton loader component to display while the main page content is initializing.
 * This improves the user experience by providing immediate visual feedback.
 */
const PageSkeleton = () => (
  <div className="animate-pulse">
    <div className="h-8 bg-gray-200 rounded-md dark:bg-gray-700 w-1/3 mb-4"></div>
    <div className="h-4 bg-gray-200 rounded-md dark:bg-gray-700 w-1/2 mb-8"></div>
    <div className="space-y-6">
      <div className="h-16 bg-gray-200 rounded-md dark:bg-gray-700"></div>
      <div className="h-16 bg-gray-200 rounded-md dark:bg-gray-700"></div>
      <div className="h-16 bg-gray-200 rounded-md dark:bg-gray-700"></div>
      <div className="h-12 bg-gray-300 rounded-md dark:bg-gray-600 w-1/4 ml-auto"></div>
    </div>
  </div>
);

/**
 * The main page component for creating a user's project profile.
 * It's wrapped in a ProtectedRoute to ensure only authenticated users can access it.
 * It handles the overall page layout, navigation, and orchestrates the form submission process,
 * including loading, success, and error states.
 */
const CreateProfilePage = () => {
  const router = useRouter();
  const { updateProfile } = useProfile();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  /**
   * Handles the submission of the profile form data.
   * This function is passed to the ProfileForm component.
   * @param data The validated form data from React Hook Form.
   */
  const handleProfileSubmit = async (data: LegacyProfileFormData | ProfileFormData) => {
    setIsLoading(true);
    setError(null);
    setIsSuccess(false);

    try {
      // Transform legacy data format to new format if needed
      let transformedData: LegacyProfileFormData;
      
      if ('profile_details' in data && 'social_links' in data) {
        // New format - transform to legacy format for updateProfile
        transformedData = {
          bio: data.profile_details.bio,
          website: data.profile_details.website,
          discord: data.social_links.discord,
          x: data.social_links.x,
          telegram: data.social_links.telegram,
        };
      } else {
        // Legacy format
        transformedData = data as LegacyProfileFormData;
      }

      const result = await updateProfile(transformedData);
      
      if (result.success) {
        setIsSuccess(true);
        // Redirect to the dashboard after a short delay to show the success message.
        setTimeout(() => {
          router.push('/dashboard');
        }, 1500);
      } else {
        throw new Error(result.error || 'Failed to create profile');
      }

    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <main className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 sm:p-6 lg:p-8">
        <div className="max-w-4xl mx-auto">
          {/* Page Header and Navigation */}
          <div className="mb-8">
            <nav className="flex items-center text-sm text-gray-500 dark:text-gray-400 mb-2">
              <Home className="h-4 w-4 mr-2" />
              <a href="/dashboard" className="hover:underline">Dashboard</a>
              <span className="mx-2">/</span>
              <span>Create Profile</span>
            </nav>
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                    Create Your Project Profile
                </h1>
                <button
                    onClick={() => router.push('/dashboard')}
                    className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"
                >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Back
                </button>
            </div>
            <p className="mt-2 text-gray-600 dark:text-gray-300">
              Help potential partners and collaborators learn about your project by providing key details.
            </p>
          </div>

          {/* Form Container */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6 sm:p-8">
            <Suspense fallback={<PageSkeleton />}>
              {/* The ProfileForm component is imported and handles all form fields and validation. */}
              {/* This page component's role is to render it and handle the submission result. */}
              <ProfileForm onSubmit={handleProfileSubmit} isSubmitting={isLoading} />
            </Suspense>
          </div>

          {/* Submission Status Messages */}
          <div className="mt-6 h-8">
            {isLoading && (
              <div className="flex items-center justify-center text-gray-600 dark:text-gray-300">
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                <span>Saving your profile...</span>
              </div>
            )}
            {isSuccess && (
              <div className="flex items-center justify-center text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/50 p-3 rounded-lg">
                <CheckCircle className="h-5 w-5 mr-2" />
                <span>Profile saved successfully! Redirecting...</span>
              </div>
            )}
            {error && (
              <div className="flex items-center justify-center text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/50 p-3 rounded-lg">
                <AlertTriangle className="h-5 w-5 mr-2" />
                <span>{error}</span>
              </div>
            )}
          </div>
        </div>
      </main>
    </ProtectedRoute>
  );
};

export default CreateProfilePage;