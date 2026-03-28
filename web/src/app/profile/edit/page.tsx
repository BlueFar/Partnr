'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import ProfileForm from '@/components/specific/ProfileForm';

interface ProfileData {
  bio: string;
  website: string;
  discord: string;
  x: string;
  telegram: string;
}

export default function EditProfilePage() {
  const router = useRouter();
  const { user } = useAuth();
  const { updateProfile } = useProfile();
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user?.uid) {
        setLoadError('User not authenticated');
        setIsLoading(false);
        return;
      }

      try {
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
          const userData = userDoc.data();
          const profile: ProfileData = {
            bio: userData.profile_details?.bio || '',
            website: userData.profile_details?.website || '',
            discord: userData.social_links?.discord || '',
            x: userData.social_links?.x || '',
            telegram: userData.social_links?.telegram || ''
          };
          setProfileData(profile);
        } else {
          setLoadError('Profile not found. Please create your profile first.');
        }
      } catch (error) {
        console.error('Error fetching profile:', error);
        setLoadError('Failed to load profile. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfile();
  }, [user?.uid]);

  const handleProfileUpdate = async (data: ProfileData) => {
    const result = await updateProfile(data);
    
    if (result.success) {
      router.push('/dashboard');
    } else {
      throw new Error(result.error || 'Failed to update profile');
    }
  };

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#f8f9fa' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', padding: '32px 24px' }}>
          <div style={{ 
            backgroundColor: '#fff', 
            borderRadius: '12px', 
            padding: '48px 32px',
            textAlign: 'center'
          }}>
            <div style={{ 
              width: '40px', 
              height: '40px', 
              border: '3px solid #e5e7eb',
              borderTop: '3px solid #3b82f6',
              borderRadius: '50%', 
              animation: 'spin 1s linear infinite',
              margin: '0 auto 20px'
            }}></div>
            <h2 style={{ 
              fontSize: '20px', 
              fontWeight: '600', 
              color: '#374151', 
              marginBottom: '8px' 
            }}>Loading Profile...</h2>
            <p style={{ color: '#6b7280' }}>Please wait while we fetch your profile data.</p>
          </div>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#f8f9fa' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', padding: '32px 24px' }}>
          <div style={{ 
            backgroundColor: '#fff', 
            borderRadius: '12px', 
            padding: '48px 32px',
            textAlign: 'center'
          }}>
            <div style={{
              width: '48px',
              height: '48px',
              backgroundColor: '#fef2f2',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px'
            }}>
              <svg 
                style={{ width: '24px', height: '24px', color: '#dc2626' }} 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={1.5} 
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" 
                />
              </svg>
            </div>
            <h2 style={{ 
              fontSize: '20px', 
              fontWeight: '600', 
              color: '#374151', 
              marginBottom: '8px' 
            }}>Unable to Load Profile</h2>
            <p style={{ color: '#6b7280', marginBottom: '24px' }}>{loadError}</p>
            <button
              onClick={() => router.push('/dashboard')}
              style={{
                backgroundColor: '#3b82f6',
                color: '#fff',
                padding: '10px 20px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '500'
              }}
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8f9fa' }}>
      {/* Header */}
      <header style={{ 
        backgroundColor: '#fff', 
        borderBottom: '1px solid #e5e7eb', 
        padding: '20px 0' 
      }}>
        <div style={{ 
          maxWidth: '800px', 
          margin: '0 auto', 
          padding: '0 24px'
        }}>
          <button
            onClick={() => router.push('/dashboard')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: 'transparent',
              border: 'none',
              cursor: 'pointer',
              fontSize: '14px',
              color: '#6b7280',
              marginBottom: '16px',
              padding: '4px 0'
            }}
          >
            <svg 
              style={{ width: '16px', height: '16px' }} 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={1.5} 
                d="M15 19l-7-7 7-7" 
              />
            </svg>
            Back to Dashboard
          </button>
          <h1 style={{ 
            fontSize: '32px', 
            fontWeight: '700', 
            color: '#111827', 
            margin: 0,
            letterSpacing: '-0.025em' 
          }}>
            Edit Profile
          </h1>
          <p style={{ 
            fontSize: '16px',
            color: '#6b7280',
            marginTop: '8px',
            lineHeight: '1.5' 
          }}>
            Update your project information and social links.
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ maxWidth: '800px', margin: '0 auto', padding: '32px 24px' }}>
        <div style={{
          backgroundColor: '#fff',
          borderRadius: '12px',
          padding: '32px',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)'
        }}>
          <ProfileForm
            initialData={profileData || undefined}
            onSubmit={handleProfileUpdate}
            isEditing={true}
          />
        </div>
      </main>
    </div>
  );
}