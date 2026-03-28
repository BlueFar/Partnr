'use client';

import React, { useState, useEffect } from 'react';
import { AdminAuditLog } from '../types/admin';
import { AdminAuditService } from '../services/adminAuditService';

interface AdminAuditViewerProps {
  userId?: string;
  className?: string;
}

export function AdminAuditViewer({ userId, className = '' }: AdminAuditViewerProps) {
  const [logs, setLogs] = useState<AdminAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lastDoc, setLastDoc] = useState<any>(null);
  const [filter, setFilter] = useState<{
    action: string;
    success: string;
    dateRange: 'all' | '24h' | '7d' | '30d';
  }>({
    action: 'all',
    success: 'all',
    dateRange: '7d'
  });

  useEffect(() => {
    loadAuditLogs();
  }, [userId, filter]);

  const loadAuditLogs = async () => {
    try {
      setLoading(true);
      setError(null);

      let result;
      if (userId) {
        result = await AdminAuditService.getUserAuditLogs(userId, 50);
      } else {
        result = await AdminAuditService.getAllAuditLogs(50);
      }

      const filteredLogs = applyFilters(result.logs);
      setLogs(filteredLogs);
      setHasMore(result.hasMore);
      setLastDoc(result.lastDoc);
    } catch (err) {
      setError('Failed to load audit logs');
      console.error('Error loading audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadMoreLogs = async () => {
    if (!hasMore || loadingMore) return;

    try {
      setLoadingMore(true);
      
      let result;
      if (userId) {
        result = await AdminAuditService.getUserAuditLogs(userId, 50, lastDoc);
      } else {
        result = await AdminAuditService.getAllAuditLogs(50, lastDoc);
      }

      const filteredLogs = applyFilters(result.logs);
      setLogs(prev => [...prev, ...filteredLogs]);
      setHasMore(result.hasMore);
      setLastDoc(result.lastDoc);
    } catch (err) {
      console.error('Error loading more logs:', err);
    } finally {
      setLoadingMore(false);
    }
  };

  const applyFilters = (auditLogs: AdminAuditLog[]): AdminAuditLog[] => {
    return auditLogs.filter(log => {
      // Action filter
      if (filter.action !== 'all' && log.action !== filter.action) {
        return false;
      }

      // Success filter
      if (filter.success !== 'all') {
        const isSuccess = filter.success === 'success';
        if (log.success !== isSuccess) {
          return false;
        }
      }

      // Date range filter
      const now = new Date();
      const logDate = log.timestamp;

      switch (filter.dateRange) {
        case '24h':
          const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          if (logDate < dayAgo) return false;
          break;
        case '7d':
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          if (logDate < weekAgo) return false;
          break;
        case '30d':
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          if (logDate < monthAgo) return false;
          break;
      }

      return true;
    });
  };

  const handleExport = async () => {
    try {
      const csvContent = await AdminAuditService.exportAuditLogs();
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error exporting audit logs:', err);
    }
  };

  const formatTimestamp = (date: Date) => {
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'subscription_status_update':
        return 'bg-blue-100 text-blue-800';
      case 'plan_assignment':
        return 'bg-green-100 text-green-800';
      case 'manual_override':
        return 'bg-orange-100 text-orange-800';
      case 'account_suspension':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading && logs.length === 0) {
    return (
      <div className={`flex justify-center items-center py-8 ${className}`}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <span className="ml-3 text-gray-600">Loading audit logs...</span>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow ${className}`}>
      <div className="p-6 border-b border-gray-200">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {userId ? 'User Audit Log' : 'Admin Audit Trail'}
            </h2>
            <p className="text-gray-600 text-sm mt-1">
              {userId ? 'Actions performed on this user account' : 'All administrative actions across the platform'}
            </p>
          </div>
          
          <button
            onClick={handleExport}
            className="mt-4 sm:mt-0 bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors text-sm"
          >
            Export CSV
          </button>
        </div>

        {/* Filters */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <select
            value={filter.action}
            onChange={(e) => setFilter(prev => ({ ...prev, action: e.target.value }))}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
          >
            <option value="all">All Actions</option>
            <option value="subscription_status_update">Status Updates</option>
            <option value="plan_assignment">Plan Assignments</option>
            <option value="manual_override">Manual Overrides</option>
            <option value="account_suspension">Account Suspensions</option>
          </select>

          <select
            value={filter.success}
            onChange={(e) => setFilter(prev => ({ ...prev, success: e.target.value }))}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
          >
            <option value="all">All Results</option>
            <option value="success">Successful</option>
            <option value="failure">Failed</option>
          </select>

          <select
            value={filter.dateRange}
            onChange={(e) => setFilter(prev => ({ ...prev, dateRange: e.target.value as any }))}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
          >
            <option value="all">All Time</option>
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>
        </div>
      </div>

      <div className="p-6">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="text-red-800">{error}</div>
          </div>
        )}

        {logs.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No audit logs found for the selected filters
          </div>
        ) : (
          <div className="space-y-4">
            {logs.map((log) => (
              <div key={log.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getActionColor(log.action)}`}>
                        {AdminAuditService.formatAction(log.action)}
                      </span>
                      
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        log.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {log.success ? 'Success' : 'Failed'}
                      </span>
                      
                      <span className="text-xs text-gray-500">
                        {formatTimestamp(log.timestamp)}
                      </span>
                    </div>

                    <div className="text-sm text-gray-900">
                      <span className="font-medium">{log.adminEmail}</span> 
                      {' '}performed{' '}
                      <span className="font-medium">{AdminAuditService.formatAction(log.action)}</span>
                      {' '}on{' '}
                      <span className="font-medium">{log.targetUserEmail}</span>
                    </div>

                    {(log.oldValue || log.newValue) && (
                      <div className="mt-2 text-xs text-gray-600">
                        {log.oldValue && (
                          <div>
                            <span className="font-medium">From:</span> {JSON.stringify(log.oldValue)}
                          </div>
                        )}
                        {log.newValue && (
                          <div>
                            <span className="font-medium">To:</span> {JSON.stringify(log.newValue)}
                          </div>
                        )}
                      </div>
                    )}

                    {log.reason && (
                      <div className="mt-2 text-xs text-gray-600">
                        <span className="font-medium">Reason:</span> {log.reason}
                      </div>
                    )}

                    {log.errorMessage && (
                      <div className="mt-2 text-xs text-red-600">
                        <span className="font-medium">Error:</span> {log.errorMessage}
                      </div>
                    )}

                    {log.metadata?.ipAddress && (
                      <div className="mt-2 text-xs text-gray-500">
                        IP: {log.metadata.ipAddress}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {hasMore && (
              <div className="text-center pt-4">
                <button
                  onClick={loadMoreLogs}
                  disabled={loadingMore}
                  className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 disabled:opacity-50 transition-colors"
                >
                  {loadingMore ? 'Loading...' : 'Load More'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}