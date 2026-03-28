'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { ModeratorInvitationForm } from '../moderator/ModeratorInvitationForm';
import { ModeratorPermissionManager } from '../moderator/ModeratorPermissionManager';
import { InteractionLogsViewer } from '../moderator/InteractionLogsViewer';
import { ConditionalRender, SettingsTab, useSettingsContext } from '../moderator/ConditionalSettingsRenderer';
import { Moderator, ModeratorAuthContext } from '../../types/moderator';
import { moderatorService } from '../../services/moderatorService';

interface ModeratorsTabProps {
  authContext: ModeratorAuthContext;
}

export default function ModeratorsTab({ authContext }: ModeratorsTabProps) {
  const { user } = useAuth();
  const [moderators, setModerators] = useState<Moderator[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'permissions' | 'logs'>('overview');

  const isProjectLead = authContext.userType === 'project_lead';
  const projectId = 'test-project-moderator-demo'; // TODO: Use actual project ID from user context

  // Load moderators
  useEffect(() => {
    const loadModerators = async () => {
      if (!projectId) return;

      setIsLoading(true);
      try {
        const projectModerators = await moderatorService.getProjectModerators(projectId);
        setModerators(projectModerators);
      } catch (error) {
        console.error('Error loading moderators:', error);
        setMessage({ type: 'error', text: 'Failed to load moderators' });
      } finally {
        setIsLoading(false);
      }
    };

    loadModerators();
  }, [projectId]);

  const handleInvitationSent = (email: string) => {
    setMessage({ 
      type: 'success', 
      text: `Invitation sent to ${email}. They will receive a secure setup link valid for 24 hours.` 
    });
  };

  const handlePermissionUpdate = (moderatorId: string, permissions: any) => {
    setModerators(prev => 
      prev.map(mod => 
        mod.id === moderatorId 
          ? { ...mod, permissions }
          : mod
      )
    );
    setMessage({ 
      type: 'success', 
      text: 'Moderator permissions updated successfully' 
    });
  };

  const handleError = (error: string) => {
    setMessage({ type: 'error', text: error });
  };

  const clearMessage = () => {
    setMessage(null);
  };

  // Auto-clear messages after 5 seconds
  useEffect(() => {
    if (message) {
      const timer = setTimeout(clearMessage, 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-2/3 mb-8"></div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          {isProjectLead ? 'Manage Moderators' : 'Moderator Dashboard'}
        </h2>
        <p className="text-gray-600 mb-6">
          {isProjectLead 
            ? 'Invite and manage up to 3 moderators with selective permissions for Account and Privacy Settings'
            : 'Your moderator activity and available permissions'
          }
        </p>
      </div>

      {/* Message Display */}
      {message && (
        <div className={`relative p-4 rounded-lg ${
          message.type === 'success' 
            ? 'bg-green-50 text-green-800 border border-green-200' 
            : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          <div className="flex justify-between items-start">
            <p>{message.text}</p>
            <button
              onClick={clearMessage}
              className="ml-4 text-current opacity-50 hover:opacity-75"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Tab Navigation - Only for Project Leads */}
      <ConditionalRender show="project_lead_only">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'overview', name: 'Overview', icon: '👥' },
              { id: 'permissions', name: 'Permissions', icon: '🔐' },
              { id: 'logs', name: 'Activity Logs', icon: '📋' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.name}</span>
              </button>
            ))}
          </nav>
        </div>
      </ConditionalRender>

      {/* Tab Content */}
      <div className="space-y-8">
        {/* Overview Tab */}
        {(activeTab === 'overview' || !isProjectLead) && (
          <div className="space-y-6">
            {/* Invitation Form - Project Lead Only */}
            <ConditionalRender show="project_lead_only">
              <SettingsTab 
                title="Invite New Moderator" 
                description="Send secure invitations to up to 3 moderators"
                requiredPermission="moderator_management"
                icon={
                  <svg className="h-6 w-6 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                  </svg>
                }
              >
                {moderators.length >= 3 ? (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                    <div className="flex">
                      <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      <div className="ml-3">
                        <h3 className="text-sm font-medium text-yellow-800">Maximum Moderators Reached</h3>
                        <p className="mt-2 text-sm text-yellow-700">
                          You have reached the maximum limit of 3 moderators. Remove a moderator to add a new one.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <ModeratorInvitationForm
                    projectId={projectId}
                    onInvitationSent={handleInvitationSent}
                    onError={handleError}
                    invitedBy={user?.uid || ''}
                  />
                )}
              </SettingsTab>
            </ConditionalRender>

            {/* Current Moderators List */}
            <SettingsTab 
              title={isProjectLead ? "Current Moderators" : "Moderator Status"} 
              description={isProjectLead ? "Manage active moderators" : "Your moderator account details"}
              icon={
                <svg className="h-6 w-6 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.196-2.121L17 20zM9 12a4 4 0 11-8 0 4 4 0 018 0zM16 12a2 2 0 104 0 2 2 0 00-4 0z" />
                </svg>
              }
            >
              {moderators.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <svg className="mx-auto h-12 w-12 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                  </svg>
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No moderators</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {isProjectLead ? 'Get started by inviting a moderator.' : 'No moderator access configured.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {moderators.map((moderator) => (
                    <div key={moderator.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <span className="text-sm font-medium text-blue-800">
                            {moderator.displayName?.charAt(0).toUpperCase() || moderator.email.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {moderator.displayName}
                          </p>
                          <p className="text-sm text-gray-500">{moderator.email}</p>
                          <p className="text-xs text-gray-400">
                            Joined {moderator.activatedAt?.toDate?.()?.toLocaleDateString() || 'N/A'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Active
                        </span>
                        <ConditionalRender show="project_lead_only">
                          <button
                            onClick={async () => {
                              try {
                                const result = await moderatorService.removeModerator(moderator.id, user?.uid || '');
                                if (result.success) {
                                  setModerators(prev => prev.filter(m => m.id !== moderator.id));
                                  setMessage({ type: 'success', text: 'Moderator removed successfully' });
                                } else {
                                  setMessage({ type: 'error', text: result.error || 'Failed to remove moderator' });
                                }
                              } catch (error) {
                                console.error('Error removing moderator:', error);
                                setMessage({ type: 'error', text: 'Failed to remove moderator' });
                              }
                            }}
                            className="text-red-600 hover:text-red-500 text-sm font-medium"
                          >
                            Remove
                          </button>
                        </ConditionalRender>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SettingsTab>
          </div>
        )}

        {/* Permissions Tab - Project Lead Only */}
        {activeTab === 'permissions' && isProjectLead && (
          <SettingsTab 
            title="Moderator Permissions" 
            description="Configure selective permissions for Account and Privacy Settings"
            requiredPermission="moderator_management"
            icon={
              <svg className="h-6 w-6 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2-2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            }
          >
            <ModeratorPermissionManager
              projectId={projectId}
              moderators={moderators}
              currentUserId={user?.uid || ''}
              onPermissionUpdate={handlePermissionUpdate}
              onError={handleError}
            />
          </SettingsTab>
        )}

        {/* Activity Logs Tab */}
        {(activeTab === 'logs' || !isProjectLead) && (
          <SettingsTab 
            title="Activity Logs" 
            description={isProjectLead 
              ? "Comprehensive audit trail of all moderator interactions" 
              : "Your moderator activity history"
            }
            icon={
              <svg className="h-6 w-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            }
          >
            <InteractionLogsViewer projectId={projectId} />
          </SettingsTab>
        )}
      </div>

      {/* Security Information */}
      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-blue-800">Security & Compliance</h3>
            <div className="mt-2 text-sm text-blue-700">
              <ul className="list-disc list-inside space-y-1">
                <li>All moderator invitations use secure, one-time tokens with 24-hour expiration</li>
                <li>Moderator sessions expire after 30 minutes for enhanced security</li>
                <li>Permissions are limited to Account and Privacy Settings sections only</li>
                <li>All moderator actions are logged with timestamps and details for audit trails</li>
                <li>Rate limiting and honeypot detection prevent unauthorized access attempts</li>
                <li>Moderators cannot see their assigned permissions (permission isolation)</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}