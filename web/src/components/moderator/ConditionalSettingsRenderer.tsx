'use client';

import React, { createContext, useContext, ReactNode } from 'react';
import { ModeratorAuthContext } from '../../types/moderator';

interface SettingsContextType {
  userType: 'project_lead' | 'moderator';
  permissions?: {
    canEditAccountSettings: boolean;
    canEditPrivacySettings: boolean;
  };
  isProjectLead: boolean;
  isModerator: boolean;
  canAccessAccountSettings: boolean;
  canAccessPrivacySettings: boolean;
  canManageModerators: boolean;
}

const SettingsContext = createContext<SettingsContextType | null>(null);

interface ConditionalSettingsProviderProps {
  children: ReactNode;
  authContext: ModeratorAuthContext;
}

/**
 * Context provider for conditional settings rendering
 * Addresses requirement: Conditional rendering based on user type and permissions
 */
export function ConditionalSettingsProvider({ 
  children, 
  authContext 
}: ConditionalSettingsProviderProps) {
  const isProjectLead = authContext.userType === 'project_lead';
  const isModerator = authContext.userType === 'moderator';

  const contextValue: SettingsContextType = {
    userType: authContext.userType,
    permissions: authContext.permissions,
    isProjectLead,
    isModerator,
    // Project leads can access everything
    canAccessAccountSettings: isProjectLead || (isModerator && authContext.permissions?.canEditAccountSettings === true),
    canAccessPrivacySettings: isProjectLead || (isModerator && authContext.permissions?.canEditPrivacySettings === true),
    // Only project leads can manage moderators
    canManageModerators: isProjectLead,
  };

  return (
    <SettingsContext.Provider value={contextValue}>
      {children}
    </SettingsContext.Provider>
  );
}

/**
 * Hook to access settings context
 */
export function useSettingsContext(): SettingsContextType {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettingsContext must be used within ConditionalSettingsProvider');
  }
  return context;
}

interface ConditionalRenderProps {
  children: ReactNode;
  show?: 'always' | 'project_lead_only' | 'moderator_only' | 'with_account_permission' | 'with_privacy_permission';
  fallback?: ReactNode;
}

/**
 * Component for conditional rendering based on user type and permissions
 * Addresses requirement: Hide/show settings sections dynamically
 */
export function ConditionalRender({ 
  children, 
  show = 'always',
  fallback = null 
}: ConditionalRenderProps) {
  const context = useSettingsContext();

  let shouldShow = false;

  switch (show) {
    case 'always':
      shouldShow = true;
      break;
    case 'project_lead_only':
      shouldShow = context.isProjectLead;
      break;
    case 'moderator_only':
      shouldShow = context.isModerator;
      break;
    case 'with_account_permission':
      shouldShow = context.canAccessAccountSettings;
      break;
    case 'with_privacy_permission':
      shouldShow = context.canAccessPrivacySettings;
      break;
    default:
      shouldShow = true;
  }

  return shouldShow ? <>{children}</> : <>{fallback}</>;
}

interface SettingsTabProps {
  children: ReactNode;
  requiredPermission?: 'account' | 'privacy' | 'moderator_management';
  title: string;
  description?: string;
  icon?: ReactNode;
}

/**
 * Settings tab component with permission-based visibility
 * Addresses requirement: Permission-based section access
 */
export function SettingsTab({ 
  children, 
  requiredPermission,
  title,
  description,
  icon 
}: SettingsTabProps) {
  const context = useSettingsContext();

  // Check if user has required permission
  let hasPermission = true;
  
  if (requiredPermission) {
    switch (requiredPermission) {
      case 'account':
        hasPermission = context.canAccessAccountSettings;
        break;
      case 'privacy':
        hasPermission = context.canAccessPrivacySettings;
        break;
      case 'moderator_management':
        hasPermission = context.canManageModerators;
        break;
    }
  }

  if (!hasPermission) {
    return (
      <div className="bg-gray-50 rounded-lg p-6">
        <div className="text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-gray-100">
            <svg className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h3 className="mt-2 text-sm font-medium text-gray-900">{title} - Access Restricted</h3>
          <p className="mt-1 text-sm text-gray-500">
            {context.isModerator 
              ? 'You don\'t have permission to access this section. Contact your project administrator.'
              : 'This section requires special permissions.'
            }
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white shadow rounded-lg">
      {/* Tab Header */}
      <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
        <div className="flex items-center">
          {icon && <div className="flex-shrink-0 mr-3">{icon}</div>}
          <div className="flex-1">
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              {title}
            </h3>
            {description && (
              <p className="mt-1 text-sm text-gray-500">
                {description}
              </p>
            )}
          </div>
          
          {/* Permission indicator for moderators */}
          {context.isModerator && (
            <div className="flex-shrink-0">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                Granted Access
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Tab Content */}
      <div className="px-4 py-5 sm:p-6">
        {children}
      </div>
    </div>
  );
}

interface ModeratorBadgeProps {
  className?: string;
}

/**
 * Badge component to indicate moderator status
 * Addresses requirement: User type identification in UI
 */
export function ModeratorBadge({ className = '' }: ModeratorBadgeProps) {
  const context = useSettingsContext();

  if (!context.isModerator) {
    return null;
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 ${className}`}>
      <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      Moderator
    </span>
  );
}

interface PermissionWarningProps {
  children: ReactNode;
  requiredPermission: 'account' | 'privacy';
}

/**
 * Warning component for permission-restricted actions
 * Addresses requirement: Permission isolation and user feedback
 */
export function PermissionWarning({ children, requiredPermission }: PermissionWarningProps) {
  const context = useSettingsContext();

  // Only show warning for moderators who don't have permission
  if (!context.isModerator) {
    return <>{children}</>;
  }

  const hasPermission = requiredPermission === 'account' 
    ? context.canAccessAccountSettings 
    : context.canAccessPrivacySettings;

  if (hasPermission) {
    return <>{children}</>;
  }

  return (
    <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
      <div className="flex">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3">
          <h3 className="text-sm font-medium text-yellow-800">
            Permission Required
          </h3>
          <div className="mt-2 text-sm text-yellow-700">
            <p>
              You need {requiredPermission} settings permission to access this feature. 
              Contact your project administrator to request access.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface UserTypeIndicatorProps {
  showIcon?: boolean;
  showText?: boolean;
  className?: string;
}

/**
 * Component to indicate current user type
 * Addresses requirement: Clear user type identification
 */
export function UserTypeIndicator({ 
  showIcon = true, 
  showText = true, 
  className = '' 
}: UserTypeIndicatorProps) {
  const context = useSettingsContext();

  const icon = context.isProjectLead ? (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ) : (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );

  const text = context.isProjectLead ? 'Project Lead' : 'Moderator';
  const colorClasses = context.isProjectLead 
    ? 'bg-blue-100 text-blue-800' 
    : 'bg-purple-100 text-purple-800';

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${colorClasses} ${className}`}>
      {showIcon && icon}
      {showText && showIcon && <span className="ml-1">{text}</span>}
      {showText && !showIcon && <span>{text}</span>}
    </span>
  );
}