'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { ConditionalSettingsProvider } from '@/components/moderator/ConditionalSettingsRenderer';
import { ModeratorAuthContext } from '@/types/moderator';

// Tab Components
import AccountTab from '@/components/settings/AccountTab';
import ModeratorAccountTab from '@/components/settings/ModeratorAccountTab';
import PrivacyTab from '@/components/settings/PrivacyTab';
import MembershipTab from '@/components/settings/MembershipTab';
import ModeratorsTab from '@/components/settings/ModeratorsTab';

type TabType = 'Account' | 'Privacy' | 'Membership' | 'Moderators';

const tabs: TabType[] = ['Account', 'Privacy', 'Membership', 'Moderators'];

export default function SettingsPage() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('Account');
  const [authContext, setAuthContext] = useState<ModeratorAuthContext | null>(null);

  // Create authentication context based on user type
  useEffect(() => {
    if (user) {
      // TODO: Replace this with actual user role detection from backend/database
      // For now, defaulting to project_lead - implement proper role detection
      const context: ModeratorAuthContext = {
        userType: 'project_lead', // TODO: Get actual user role from backend
        userId: user.uid,
        email: user.email || '',
        displayName: user.displayName || '',
        permissions: {
          canEditAccountSettings: true,
          canEditPrivacySettings: true,
        },
      };
      setAuthContext(context);
    }
  }, [user]);

  // Filter tabs based on user type and permissions
  const getVisibleTabs = (): TabType[] => {
    if (!authContext) return [];
    
    const baseTabs: TabType[] = ['Account'];
    
    // Add Privacy tab if user has permission
    if (authContext.userType === 'project_lead' || authContext.permissions?.canEditPrivacySettings) {
      baseTabs.push('Privacy');
    }
    
    // Add Membership tab only for project leads (moderators shouldn't see it)
    if (authContext.userType === 'project_lead') {
      baseTabs.push('Membership');
    }
    
    // Add Moderators tab only for project leads
    if (authContext.userType === 'project_lead') {
      baseTabs.push('Moderators');
    }
    
    return baseTabs;
  };

  const visibleTabs = getVisibleTabs();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <p className="text-gray-600">Please log in to access settings.</p>
        </div>
      </div>
    );
  }

  if (!authContext) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-center">
          <p className="text-gray-600">Loading settings...</p>
        </div>
      </div>
    );
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 'Account':
        // Show different account tab based on user type
        return authContext?.userType === 'moderator' ? <ModeratorAccountTab /> : <AccountTab />;
      case 'Privacy':
        return <PrivacyTab />;
      case 'Membership':
        return <MembershipTab />;
      case 'Moderators':
        return <ModeratorsTab authContext={authContext} />;
      default:
        return authContext?.userType === 'moderator' ? <ModeratorAccountTab /> : <AccountTab />;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-gray-600">Manage your account settings and preferences</p>
      </div>

      {/* Tab Navigation */}
      <div className="mb-6">
        <div className="flex space-x-8 border-b border-gray-200">
          {visibleTabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ${
                activeTab === tab
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <ConditionalSettingsProvider authContext={authContext}>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          {renderTabContent()}
        </div>
      </ConditionalSettingsProvider>
    </div>
  );
}