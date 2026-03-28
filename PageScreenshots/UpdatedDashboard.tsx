'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signOut } from 'firebase/auth';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase'; // Assuming your firebase config is here

// --- Helper Components (for better structure) ---

// Icon components for UI clarity
const UserIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
    <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
  </svg>
);

const LogoutIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
  </svg>
);

const EditIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
        <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" />
        <path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" />
    </svg>
);

const CreateIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
    </svg>
);


// --- Main Dashboard Page Component ---

export default function DashboardPage() {
  const router = useRouter();
  const [user, loading, error] = useAuthState(auth);
  const [loggingOut, setLoggingOut] = useState(false);
  
  // --- State for Profile Completion ---
  // In a real app, this would come from your Redux store or a Firestore hook.
  // We simulate it here to demonstrate the conditional logic.
  const [hasCompleteProfile, setHasCompleteProfile] = useState(false);
  const [checkingProfile, setCheckingProfile] = useState(true);

  // --- Effect to check user's profile status ---
  useEffect(() => {
    if (user) {
      // Simulate an API call to check profile status
      setCheckingProfile(true);
      setTimeout(() => {
        // This is where you'd check your user object from Redux/Firestore
        // Example logic based on the prompt:
        const profileIsComplete =
          user?.displayName && // Example check
          (user.email?.length || 0) > 5; // Another example check
        
        setHasCompleteProfile(profileIsComplete);
        setCheckingProfile(false);
      }, 1500); // Simulate network delay
    } else if (!loading) {
        // If there's no user and we are not in a loading state, redirect to home.
        router.push('/');
    }
  }, [user, loading, router]);

  // --- Logout Handler ---
  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await signOut(auth);
      // Redirect to the homepage after successful logout
      router.push('/');
    } catch (err) {
      console.error('Logout error:', err);
      // Optionally, show an error message to the user
    } finally {
      setLoggingOut(false);
    }
  };

  // --- Render Loading State ---
  if (loading || checkingProfile) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
            <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-blue-500 mx-auto"></div>
            <h2 className="mt-4 text-xl font-semibold text-gray-700">Loading Dashboard...</h2>
            <p className="text-gray-500">Please wait while we get everything ready for you.</p>
        </div>
      </div>
    );
  }
  
  // --- Render Error State ---
  if (error) {
      return (
          <div className="flex items-center justify-center min-h-screen bg-red-50">
              <p className="text-red-600 font-semibold">Error: {error.message}</p>
          </div>
      );
  }

  // --- Main Component Render ---
  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200">
      <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        
        {/* ============================================= */}
        {/* ==  1. NEW: Authentication Header Section  == */}
        {/* ============================================= */}
        <header className="bg-white dark:bg-gray-800 shadow-md rounded-lg p-4 mb-6 flex flex-col sm:flex-row justify-between items-center">
          <div className="flex items-center mb-4 sm:mb-0">
            <UserIcon />
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">Welcome!</h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">{user?.email || 'User'}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full sm:w-auto flex items-center justify-center px-4 py-2 bg-red-500 text-white font-semibold rounded-lg shadow-md hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-opacity-75 transition-colors duration-300 disabled:bg-red-300 disabled:cursor-not-allowed"
          >
            <LogoutIcon />
            {loggingOut ? 'Logging out...' : 'Logout'}
          </button>
        </header>

        {/* ==================================================== */}
        {/* ==  2. NEW: Profile Creation Call-to-Action Card  == */}
        {/* ==================================================== */}
        <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg p-6 mb-6">
          {hasCompleteProfile ? (
            // --- STATE: Profile is COMPLETE ---
            <div className="flex flex-col sm:flex-row items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Profile Ready</h2>
                <p className="text-gray-600 dark:text-gray-400 mt-1">Your project profile is set up and visible. You can edit it anytime.</p>
              </div>
              <Link href="/profile/edit" passHref>
                <a className="mt-4 sm:mt-0 w-full sm:w-auto flex items-center justify-center px-6 py-3 bg-blue-500 text-white font-semibold rounded-lg shadow-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-opacity-75 transition-all duration-300">
                  <EditIcon />
                  Edit Profile
                </a>
              </Link>
            </div>
          ) : (
            // --- STATE: Profile is INCOMPLETE ---
            <div className="text-center sm:text-left">
              <h2 className="text-2xl font-bold text-yellow-500">Action Required!</h2>
              <p className="text-gray-600 dark:text-gray-400 mt-2">
                Your project profile is incomplete. A complete profile is essential for attracting contributors and gaining visibility in the ecosystem.
              </p>
              <div className="mt-6">
                <Link href="/profile/create" passHref>
                  <a className="inline-flex items-center justify-center px-8 py-3 bg-green-500 text-white font-bold rounded-lg shadow-lg hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-400 focus:ring-opacity-75 transition-all duration-300 transform hover:scale-105">
                    <CreateIcon />
                    Create Your Profile Now
                  </a>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* ================================================= */}
        {/* ==  3. PRESERVED: Existing Dashboard Content   == */}
        {/* ================================================= */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* This is where your existing dashboard cards/widgets would go. */}
          {/* I've added some placeholders to illustrate the layout. */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
            <h3 className="font-bold text-lg">Project Analytics</h3>
            <p className="text-gray-600 dark:text-gray-400 mt-2">Existing dashboard card 1...</p>
          </div>
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
            <h3 className="font-bold text-lg">Contributor Activity</h3>
            <p className="text-gray-600 dark:text-gray-400 mt-2">Existing dashboard card 2...</p>
          </div>
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
            <h3 className="font-bold text-lg">Funding Status</h3>
            <p className="text-gray-600 dark:text-gray-400 mt-2">Existing dashboard card 3...</p>
          </div>
        </div>
      </main>
    </div>
  );
}
