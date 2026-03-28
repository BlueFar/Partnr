'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';

interface ProfileData {
  bio: string;
  website: string;
  discord: string;
  x: string;
  telegram: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { fetchProfile } = useProfile();
  
  const [hasCompleteProfile, setHasCompleteProfile] = useState(false);
  const [checkingProfile, setCheckingProfile] = useState(true);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      if (user) {
        setCheckingProfile(true);
        try {
          const result = await fetchProfile();
          if (result.success && result.data) {
            setProfileData(result.data);
            // Check if profile has essential data
            const profileIsComplete = (result.data.projectName && result.data.projectName.length > 0) || 
                                    (result.data.projectDescription && result.data.projectDescription.length > 0);
            setHasCompleteProfile(profileIsComplete);
          } else {
            // No profile data found - user needs to create profile
            setHasCompleteProfile(false);
            setProfileData(null);
          }
        } catch (error) {
          console.error('Error loading profile:', error);
          setHasCompleteProfile(false);
          setProfileData(null);
        } finally {
          setCheckingProfile(false);
        }
      }
    };

    loadProfile();
  }, [user, fetchProfile]);

  if (checkingProfile) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-dashed border-blue-600 rounded-full animate-spin mx-auto"></div>
          <h2 className="mt-4 text-xl font-semibold text-gray-700">Loading Dashboard...</h2>
          <p className="text-gray-500">Please wait while we get everything ready for you.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <section className="mb-8">
        <h2 className="text-4xl font-bold text-gray-900 mb-2 tracking-tight">
          Welcome back, {user?.displayName?.split(' ')[0] || 'John'}!
        </h2>
        <p className="text-base text-gray-600 leading-relaxed">
          Manage your projects and profile from your dashboard.
        </p>
      </section>

      {/* Profile Complete Card */}
      <div className="bg-white border-2 border-dashed border-gray-300 rounded-xl p-6 mb-8">
        <div className="flex items-start justify-between">
          <div className="flex items-start flex-1">
            <div className="w-6 h-6 bg-gray-100 rounded-md flex items-center justify-center mr-4 mt-0.5 flex-shrink-0">
              <svg className="w-3.5 h-3.5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                <path 
                  fillRule="evenodd" 
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                  clipRule="evenodd" 
                />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900 mb-1.5">
                {hasCompleteProfile ? 'Profile Complete' : 'Profile Incomplete'}
              </h3>
              <p className="text-sm text-gray-600 mb-5 leading-relaxed">
                {hasCompleteProfile 
                  ? 'Your project profile is set up and ready to go!' 
                  : 'Complete your profile to start connecting with partners.'
                }
              </p>
              
              {/* Profile Details */}
              {profileData ? (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-sm font-medium text-gray-700 mb-1.5">Bio</h4>
                      <p className="text-sm text-gray-600 leading-relaxed">
                        {profileData.bio || 'No bio added yet'}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-700 mb-1.5">Website</h4>
                      {profileData.website ? (
                        <div className="flex items-center gap-1.5">
                          <svg className="w-3.5 h-3.5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9v-9m0-9v9" />
                          </svg>
                          <span className="text-sm text-gray-600">{profileData.website}</span>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-400 italic">No website added</p>
                      )}
                    </div>
                  </div>
                  
                  {/* Social Links */}
                  <div>
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Social Links</h4>
                    <div className="flex gap-3 flex-wrap">
                      {profileData.discord && (
                        <a
                          href={profileData.discord}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-8 h-8 bg-gray-50 border border-gray-200 rounded-lg flex items-center justify-center hover:bg-gray-100 hover:border-gray-300 transition-all duration-200 hover:scale-105"
                          title={`Discord: ${profileData.discord.replace('https://discord.gg/', '')}`}
                        >
                          <Image src="/icons/discord.png" alt="Discord" width={20} height={20} className="object-contain" />
                        </a>
                      )}
                      {profileData.x && (
                        <a
                          href={profileData.x}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-8 h-8 bg-gray-50 border border-gray-200 rounded-lg flex items-center justify-center hover:bg-gray-100 hover:border-gray-300 transition-all duration-200 hover:scale-105"
                          title={`X (Twitter): ${profileData.x.replace('https://x.com/', '@')}`}
                        >
                          <Image src="/icons/x.png" alt="X (Twitter)" width={20} height={20} className="object-contain" />
                        </a>
                      )}
                      {profileData.telegram && (
                        <a
                          href={profileData.telegram}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-8 h-8 bg-gray-50 border border-gray-200 rounded-lg flex items-center justify-center hover:bg-gray-100 hover:border-gray-300 transition-all duration-200 hover:scale-105"
                          title={`Telegram: ${profileData.telegram.replace('https://t.me/', '@')}`}
                        >
                          <Image src="/icons/telegram.png" alt="Telegram" width={20} height={20} className="object-contain" />
                        </a>
                      )}
                      {!profileData.discord && !profileData.x && !profileData.telegram && (
                        <p className="text-sm text-gray-400 italic">No social links added</p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-400 italic mb-5">Loading profile data...</p>
              )}
              
              {/* Edit Profile Button */}
              <button 
                onClick={() => router.push('/profile/edit')}
                className="flex items-center gap-2 text-sm font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 hover:bg-gray-100 hover:border-gray-300 transition-all duration-200"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Edit Profile
              </button>
            </div>
          </div>
          <span className={`px-3 py-1.5 rounded-md text-xs font-medium text-white whitespace-nowrap ${
            hasCompleteProfile ? 'bg-gray-900' : 'bg-amber-500'
          }`}>
            {hasCompleteProfile ? 'Complete' : 'Incomplete'}
          </span>
        </div>
      </div>

      {/* Dashboard Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Projects</h3>
          <p className="text-sm text-gray-600 mb-5 leading-relaxed">Manage your active projects</p>
          <p className="text-sm text-gray-400 italic">No active projects yet. Start by creating your first project.</p>
        </div>
        
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Collaborations</h3>
          <p className="text-sm text-gray-600 mb-5 leading-relaxed">Track your team collaborations</p>
          <p className="text-sm text-gray-400 italic">No collaborations yet. Complete your profile to get started.</p>
        </div>
        
        <div className="bg-white border border-gray-200 rounded-xl p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Activity</h3>
          <p className="text-sm text-gray-600 mb-5 leading-relaxed">Recent activity and updates</p>
          <p className="text-sm text-gray-400 italic">No recent activity to show.</p>
        </div>
      </div>
    </div>
  );
}