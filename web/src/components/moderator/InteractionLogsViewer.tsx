'use client';

import React, { useState, useEffect } from 'react';
import { ModeratorLog } from '../../types/moderator';
import { moderatorService } from '../../services/moderatorService';
import { useSettingsContext } from './ConditionalSettingsRenderer';

interface InteractionLogsViewerProps {
  projectId: string;
  className?: string;
}

type FilterType = 'all' | 'posts' | 'messages' | 'settings' | 'account' | 'privacy';

export function InteractionLogsViewer({ projectId, className = '' }: InteractionLogsViewerProps) {
  const [logs, setLogs] = useState<ModeratorLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateRange, setDateRange] = useState<{
    startDate: string;
    endDate: string;
  }>({
    startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Last 7 days
    endDate: new Date().toISOString().split('T')[0],
  });

  const context = useSettingsContext();

  useEffect(() => {
    loadLogs();
  }, [projectId, filter, dateRange]);

  const loadLogs = async () => {
    setLoading(true);
    setError(null);

    try {
      // In development mode, show mock data instead of making API calls
      if (process.env.NODE_ENV === 'development') {
        // Simulate loading delay
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Set mock data for demonstration
        const mockLogs: ModeratorLog[] = [
          {
            id: 'log-1',
            projectId,
            moderatorId: 'mod-1',
            moderatorEmail: 'moderator1@example.com',
            action: 'Account settings updated',
            actionType: 'account_modified',
            timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
            details: { section: 'profile', changes: ['displayName'] },
            targetId: null,
          },
          {
            id: 'log-2',
            projectId,
            moderatorId: 'mod-1',
            moderatorEmail: 'moderator1@example.com',
            action: 'Privacy settings updated',
            actionType: 'privacy_changed',
            timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000), // 5 hours ago
            details: { section: 'privacy', changes: ['visibility'] },
            targetId: null,
          },
          {
            id: 'log-3',
            projectId,
            moderatorId: 'mod-2',
            moderatorEmail: 'moderator2@example.com',
            action: 'Post created',
            actionType: 'post_created',
            timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
            details: { postTitle: 'Project Update', postId: 'post-123' },
            targetId: 'post-123',
          }
        ];
        
        setLogs(mockLogs);
        return;
      }

      // Production API call logic
      const filters: any = {};

      // Apply action type filter
      if (filter !== 'all') {
        const actionTypeMap: Record<FilterType, string> = {
          posts: 'post_created',
          messages: 'message_sent',
          settings: 'settings_updated',
          account: 'account_modified',
          privacy: 'privacy_changed',
          all: '',
        };
        if (actionTypeMap[filter]) {
          filters.actionType = actionTypeMap[filter];
        }
      }

      // Apply date range
      if (dateRange.startDate) {
        filters.startDate = new Date(dateRange.startDate);
      }
      if (dateRange.endDate) {
        filters.endDate = new Date(dateRange.endDate + 'T23:59:59.999Z');
      }

      const fetchedLogs = await moderatorService.getModeratorLogs(projectId, filters);
      setLogs(fetchedLogs);
    } catch (err) {
      setError('Failed to load interaction logs');
      console.error('Error loading logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(log => {
    if (!searchTerm) return true;
    
    return (
      log.moderatorEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      JSON.stringify(log.details).toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const getActionIcon = (actionType: string) => {
    switch (actionType) {
      case 'post_created':
        return (
          <svg className="h-5 w-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C20.832 18.477 19.246 18 17.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        );
      case 'message_sent':
        return (
          <svg className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        );
      case 'settings_updated':
        return (
          <svg className="h-5 w-5 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        );
      case 'account_modified':
        return (
          <svg className="h-5 w-5 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        );
      case 'privacy_changed':
        return (
          <svg className="h-5 w-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2-2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        );
      default:
        return (
          <svg className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        );
    }
  };

  const formatActionDetails = (log: ModeratorLog) => {
    const details = log.details;
    
    switch (log.actionType) {
      case 'post_created':
        return `Created post: "${details.title || 'Untitled'}"${details.category ? ` in ${details.category}` : ''}`;
      case 'message_sent':
        return `Sent message${details.recipient ? ` to ${details.recipient}` : ''}${details.subject ? `: ${details.subject}` : ''}`;
      case 'settings_updated':
        if (details.targetModeratorId) {
          return `Updated moderator permissions for ${details.targetModeratorId}`;
        }
        return `Updated project settings${details.section ? ` - ${details.section}` : ''}`;
      case 'account_modified':
        return details.displayName ? `Updated account (Display name: ${details.displayName})` : 'Modified account settings';
      case 'privacy_changed':
        return `Updated privacy settings${details.setting ? ` - ${details.setting}` : ''}`;
      default:
        return log.action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
  };

  if (loading) {
    return (
      <div className={`bg-white shadow rounded-lg p-6 ${className}`}>
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="flex space-x-4">
                <div className="rounded-full bg-gray-200 h-10 w-10"></div>
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-white shadow rounded-lg p-6 ${className}`}>
        <div className="text-center">
          <svg className="mx-auto h-12 w-12 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.99-.833-2.76 0L3.054 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">Error Loading Logs</h3>
          <p className="mt-1 text-sm text-gray-500">{error}</p>
          <div className="mt-6">
            <button
              onClick={loadLogs}
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white shadow rounded-lg ${className}`}>
      <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              Moderator Activity Logs
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {context.isProjectLead 
                ? 'Comprehensive audit trail of all moderator interactions' 
                : 'Your moderator activity history and other moderator actions'}
            </p>
          </div>
          
          <div className="flex items-center space-x-4">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
              {filteredLogs.length} entries
            </span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="px-4 py-4 border-b border-gray-200 bg-gray-50">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Action Type Filter */}
          <div>
            <label htmlFor="filter" className="block text-sm font-medium text-gray-700 mb-1">
              Action Type
            </label>
            <select
              id="filter"
              value={filter}
              onChange={(e) => setFilter(e.target.value as FilterType)}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            >
              <option value="all">All Actions</option>
              <option value="posts">Posts</option>
              <option value="messages">Messages</option>
              <option value="settings">Settings</option>
              <option value="account">Account</option>
              <option value="privacy">Privacy</option>
            </select>
          </div>

          {/* Date Range */}
          <div>
            <label htmlFor="startDate" className="block text-sm font-medium text-gray-700 mb-1">
              Date Range
            </label>
            <div className="flex space-x-2">
              <input
                type="date"
                id="startDate"
                value={dateRange.startDate}
                onChange={(e) => setDateRange(prev => ({ ...prev, startDate: e.target.value }))}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
              <input
                type="date"
                value={dateRange.endDate}
                onChange={(e) => setDateRange(prev => ({ ...prev, endDate: e.target.value }))}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
            </div>
          </div>

          {/* Search */}
          <div>
            <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-1">
              Search
            </label>
            <input
              type="text"
              id="search"
              placeholder="Search logs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            />
          </div>
        </div>
      </div>

      {/* Logs List */}
      <div className="divide-y divide-gray-200">
        {filteredLogs.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">No activity logs</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm || filter !== 'all' 
                ? 'No logs match your current filters.' 
                : 'No moderator activity has been recorded yet.'}
            </p>
          </div>
        ) : (
          <div className="max-h-96 overflow-y-auto">
            {filteredLogs.map((log) => (
              <div key={log.id} className="px-4 py-4 hover:bg-gray-50">
                <div className="flex space-x-3">
                  <div className="flex-shrink-0 pt-1">
                    {getActionIcon(log.actionType)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <p className="text-sm font-medium text-gray-900">
                          {context.isProjectLead ? log.moderatorEmail : 'You'}
                        </p>
                        {context.isProjectLead && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                            Moderator
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500">
                        {log.timestamp.toLocaleString()}
                      </p>
                    </div>
                    
                    <p className="text-sm text-gray-600 mt-1">
                      {formatActionDetails(log)}
                    </p>

                    {/* Additional details for project leads */}
                    {context.isProjectLead && log.details && Object.keys(log.details).length > 0 && (
                      <details className="mt-2">
                        <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-700">
                          View details
                        </summary>
                        <div className="mt-1 p-2 bg-gray-50 rounded text-xs text-gray-600">
                          <pre className="whitespace-pre-wrap">
                            {JSON.stringify(log.details, null, 2)}
                          </pre>
                        </div>
                      </details>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Security notice */}
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center">
          <svg className="h-4 w-4 text-gray-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
          </svg>
          <p className="text-xs text-gray-500">
            All moderator actions are logged with timestamps and details for security auditing. 
            {context.isModerator && ' You can only see your own activity and general moderator actions.'}
          </p>
        </div>
      </div>
    </div>
  );
}