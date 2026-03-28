'use client';

import React, { useState, useEffect } from 'react';
import { Moderator, ModeratorPermissions } from '../../types/moderator';
import { moderatorService } from '../../services/moderatorService';

interface ModeratorPermissionManagerProps {
  projectId: string;
  moderators: Moderator[];
  currentUserId: string; // Project lead ID
  onPermissionUpdate: (moderatorId: string, permissions: ModeratorPermissions) => void;
  onError: (error: string) => void;
}

export function ModeratorPermissionManager({
  projectId,
  moderators,
  currentUserId,
  onPermissionUpdate,
  onError,
}: ModeratorPermissionManagerProps) {
  const [updatingModerator, setUpdatingModerator] = useState<string | null>(null);
  const [expandedModerator, setExpandedModerator] = useState<string | null>(null);

  const handlePermissionToggle = async (
    moderatorId: string,
    permissionKey: keyof ModeratorPermissions,
    newValue: boolean
  ) => {
    setUpdatingModerator(moderatorId);

    try {
      const moderator = moderators.find(m => m.id === moderatorId);
      if (!moderator) {
        onError('Moderator not found');
        return;
      }

      const updatedPermissions = {
        ...moderator.permissions,
        [permissionKey]: newValue,
      };

      const result = await moderatorService.updateModeratorPermissions(
        moderatorId,
        updatedPermissions,
        currentUserId
      );

      if (result.success) {
        onPermissionUpdate(moderatorId, updatedPermissions);
      } else {
        onError(result.error || 'Failed to update permissions');
      }
    } catch (error) {
      onError('Network error. Please try again.');
    } finally {
      setUpdatingModerator(null);
    }
  };

  const getPermissionDescription = (key: keyof ModeratorPermissions): string => {
    switch (key) {
      case 'canEditAccountSettings':
        return 'Manage account settings like email, password, and profile information';
      case 'canEditPrivacySettings':
        return 'Control privacy settings, data sharing preferences, and visibility options';
      default:
        return '';
    }
  };

  const getPermissionRisk = (key: keyof ModeratorPermissions): 'low' | 'medium' | 'high' => {
    switch (key) {
      case 'canEditAccountSettings':
        return 'medium';
      case 'canEditPrivacySettings':
        return 'high';
      default:
        return 'low';
    }
  };

  if (moderators.length === 0) {
    return (
      <div className="bg-gray-50 rounded-lg p-6 text-center">
        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
        </svg>
        <h3 className="mt-2 text-sm font-medium text-gray-900">No moderators</h3>
        <p className="mt-1 text-sm text-gray-500">Get started by inviting a moderator.</p>
      </div>
    );
  }

  return (
    <div className="bg-white shadow rounded-lg">
      <div className="px-4 py-5 sm:p-6">
        <h3 className="text-lg leading-6 font-medium text-gray-900 mb-6">
          Moderator Permissions
        </h3>

        <div className="space-y-6">
          {moderators.map((moderator) => (
            <div key={moderator.id} className="border border-gray-200 rounded-lg">
              {/* Moderator Header */}
              <div className="px-4 py-3 bg-gray-50 rounded-t-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                        <span className="text-sm font-medium text-blue-800">
                          {moderator.displayName.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-gray-900">
                        {moderator.displayName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {moderator.email}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      Active
                    </span>
                    <button
                      onClick={() => setExpandedModerator(
                        expandedModerator === moderator.id ? null : moderator.id
                      )}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <svg 
                        className={`h-5 w-5 transform transition-transform ${
                          expandedModerator === moderator.id ? 'rotate-180' : ''
                        }`}
                        fill="none" 
                        viewBox="0 0 24 24" 
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>

              {/* Permission Controls */}
              {expandedModerator === moderator.id && (
                <div className="px-4 py-4 space-y-4">
                  {(Object.keys(moderator.permissions) as Array<keyof ModeratorPermissions>).map((permissionKey) => {
                    const isEnabled = moderator.permissions[permissionKey];
                    const isUpdating = updatingModerator === moderator.id;
                    const risk = getPermissionRisk(permissionKey);
                    const description = getPermissionDescription(permissionKey);

                    return (
                      <div key={permissionKey} className="flex items-start space-x-3">
                        <div className="flex-shrink-0 pt-1">
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() => handlePermissionToggle(
                              moderator.id, 
                              permissionKey, 
                              !isEnabled
                            )}
                            className={`${
                              isEnabled 
                                ? 'bg-blue-600' 
                                : 'bg-gray-200'
                            } relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            <span
                              className={`${
                                isEnabled ? 'translate-x-5' : 'translate-x-0'
                              } pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`}
                            />
                          </button>
                        </div>
                        
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <label className="text-sm font-medium text-gray-900 capitalize">
                              {permissionKey.replace(/([A-Z])/g, ' $1').trim()}
                            </label>
                            
                            {/* Risk indicator */}
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                              risk === 'high' 
                                ? 'bg-red-100 text-red-800' 
                                : risk === 'medium'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-green-100 text-green-800'
                            }`}>
                              {risk} risk
                            </span>
                            
                            {isUpdating && (
                              <svg className="animate-spin h-4 w-4 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                              </svg>
                            )}
                          </div>
                          
                          <p className="text-xs text-gray-500 mt-1">
                            {description}
                          </p>
                        </div>
                      </div>
                    );
                  })}

                  {/* Last updated info */}
                  <div className="pt-3 border-t border-gray-100">
                    <p className="text-xs text-gray-500">
                      <strong>Joined:</strong> {moderator.activatedAt?.toLocaleDateString()}
                      {moderator.lastLoginAt && (
                        <>
                          {' • '}
                          <strong>Last login:</strong> {moderator.lastLoginAt.toLocaleDateString()}
                        </>
                      )}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Security notice */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-blue-800">Permission Security</h3>
              <div className="mt-2 text-sm text-blue-700">
                <ul className="list-disc list-inside space-y-1">
                  <li>Moderators cannot see which permissions they have been granted</li>
                  <li>All permission changes are logged and auditable</li>
                  <li>Permissions only apply to Account and Privacy Settings sections</li>
                  <li>Moderators cannot manage other moderators or add new ones</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}