'use client';

import React, { useState, useEffect } from 'react';
import { UserProfile } from '../types/user';
import { SubscriptionPlan, SubscriptionStatus, UserSubscription } from '../types/subscription';
import { UserService } from '../services/userService';
import { useSubscriptionPlans } from '../hooks/useSubscriptionPlans';

interface AdminSubscriptionManagerProps {
  className?: string;
}

export function AdminSubscriptionManager({ className = '' }: AdminSubscriptionManagerProps) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [userSubscription, setUserSubscription] = useState<UserSubscription | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<SubscriptionStatus | 'all'>('all');
  
  const { plans } = useSubscriptionPlans();

  useEffect(() => {
    loadUsers();
  }, [statusFilter]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      
      let fetchedUsers: UserProfile[];
      
      if (statusFilter === 'all') {
        // For demo purposes, we'll need to implement a getAllUsers method
        // For now, we'll fetch users by each status
        const statusPromises = ['trial', 'active', 'expired', 'cancelled'].map(status =>
          UserService.getUsersBySubscriptionStatus(status as SubscriptionStatus)
        );
        
        const userArrays = await Promise.all(statusPromises);
        fetchedUsers = userArrays.flat();
      } else {
        fetchedUsers = await UserService.getUsersBySubscriptionStatus(statusFilter);
      }
      
      setUsers(fetchedUsers);
    } catch (err) {
      setError('Failed to load users');
      console.error('Error loading users:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter(user =>
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (user.displayName && user.displayName.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleUserSelect = async (user: UserProfile) => {
    try {
      setSelectedUser(user);
      setLoading(true);
      
      // Fetch detailed subscription info
      const subscription = await UserService.getUserSubscription?.(user.id);
      setUserSubscription(subscription || null);
    } catch (err) {
      console.error('Error fetching user subscription:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (newStatus: SubscriptionStatus, subscriptionId?: string) => {
    if (!selectedUser) return;

    try {
      setLoading(true);
      await UserService.updateSubscriptionStatus(selectedUser.id, newStatus, subscriptionId);
      
      // Refresh user data
      await handleUserSelect(selectedUser);
      await loadUsers(); // Refresh the users list
      
    } catch (err) {
      setError('Failed to update subscription status');
      console.error('Error updating status:', err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadgeColor = (status: SubscriptionStatus) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'trial': return 'bg-blue-100 text-blue-800';
      case 'expired': return 'bg-red-100 text-red-800';
      case 'cancelled': return 'bg-gray-100 text-gray-800';
      case 'past_due': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className={`bg-white rounded-lg shadow ${className}`}>
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900">
          Subscription Management
        </h2>
        <p className="text-gray-600 text-sm mt-1">
          Manage user subscriptions and billing status
        </p>
      </div>

      <div className="p-6">
        {/* Filters and Search */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search users by email or name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as SubscriptionStatus | 'all')}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="trial">Trial</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="cancelled">Cancelled</option>
            <option value="past_due">Past Due</option>
          </select>
          
          <button
            onClick={loadUsers}
            disabled={loading}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="text-red-800">{error}</div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Users List */}
          <div className="lg:col-span-1">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Users ({filteredUsers.length})
            </h3>
            
            {loading && !selectedUser ? (
              <div className="text-center py-4 text-gray-500">Loading...</div>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {filteredUsers.map((user) => (
                  <div
                    key={user.id}
                    onClick={() => handleUserSelect(user)}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      selectedUser?.id === user.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900 truncate">
                          {user.displayName || user.email}
                        </div>
                        <div className="text-sm text-gray-500 truncate">
                          {user.email}
                        </div>
                      </div>
                      <span className={`px-2 py-1 text-xs rounded-full ${getStatusBadgeColor(user.subscription_status)}`}>
                        {user.subscription_status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* User Details */}
          <div className="lg:col-span-2">
            {selectedUser ? (
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  User Details
                </h3>
                
                <div className="bg-gray-50 rounded-lg p-4 mb-6">
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Email</dt>
                      <dd className="text-sm text-gray-900">{selectedUser.email}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Display Name</dt>
                      <dd className="text-sm text-gray-900">{selectedUser.displayName || 'Not set'}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Company</dt>
                      <dd className="text-sm text-gray-900">{selectedUser.company || 'Not set'}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Created</dt>
                      <dd className="text-sm text-gray-900">
                        {selectedUser.createdAt.toLocaleDateString()}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Subscription Status Management */}
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="text-md font-medium text-gray-900 mb-4">
                    Subscription Management
                  </h4>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Current Status
                      </label>
                      <span className={`inline-flex px-3 py-1 rounded-full text-sm ${getStatusBadgeColor(selectedUser.subscription_status)}`}>
                        {selectedUser.subscription_status}
                      </span>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Update Status
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {(['trial', 'active', 'expired', 'cancelled', 'past_due'] as SubscriptionStatus[]).map((status) => (
                          <button
                            key={status}
                            onClick={() => handleStatusUpdate(status)}
                            disabled={loading || selectedUser.subscription_status === status}
                            className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                              selectedUser.subscription_status === status
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : 'bg-blue-500 text-white hover:bg-blue-600'
                            }`}
                          >
                            {status}
                          </button>
                        ))}
                      </div>
                    </div>

                    {userSubscription && (
                      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                        <h5 className="text-sm font-medium text-gray-900 mb-2">
                          Subscription Details
                        </h5>
                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                          <div>
                            <dt className="text-gray-500">Plan ID</dt>
                            <dd className="text-gray-900">{userSubscription.planId}</dd>
                          </div>
                          <div>
                            <dt className="text-gray-500">Billing Cycle</dt>
                            <dd className="text-gray-900">{userSubscription.billingCycle}</dd>
                          </div>
                          <div>
                            <dt className="text-gray-500">Period Start</dt>
                            <dd className="text-gray-900">
                              {userSubscription.currentPeriodStart.toLocaleDateString()}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-gray-500">Period End</dt>
                            <dd className="text-gray-900">
                              {userSubscription.currentPeriodEnd.toLocaleDateString()}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-64 text-gray-500">
                Select a user to view and manage their subscription
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}