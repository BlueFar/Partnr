'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/hooks/useAuth';
import { validatePasswordStrength, passwordChangeRateLimit } from '@/utils/settingsValidation';

interface PasswordChangeData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export default function ModeratorAccountTab() {
  const { user, changePassword } = useAuth();
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const passwordForm = useForm<PasswordChangeData>({
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    }
  });

  const handlePasswordSubmit = async (data: PasswordChangeData) => {
    setPasswordMessage(null);

    if (!user?.uid) {
      setPasswordMessage({ type: 'error', text: 'User not authenticated.' });
      return;
    }

    // Rate limiting check
    const rateLimitResult = passwordChangeRateLimit(user.uid);
    if (!rateLimitResult.allowed) {
      const resetTime = new Date(rateLimitResult.resetTime || 0);
      setPasswordMessage({ 
        type: 'error', 
        text: `Too many password change attempts. Please try again after ${resetTime.toLocaleTimeString()}.` 
      });
      return;
    }

    // Password match validation
    if (data.newPassword !== data.confirmPassword) {
      setPasswordMessage({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    // Password strength validation
    const strengthValidation = validatePasswordStrength(data.newPassword);
    if (!strengthValidation.isValid) {
      setPasswordMessage({ 
        type: 'error', 
        text: `Password requirements not met: ${strengthValidation.errors.join(', ')}.` 
      });
      return;
    }

    // Don't allow same password
    if (data.currentPassword === data.newPassword) {
      setPasswordMessage({ type: 'error', text: 'New password must be different from current password.' });
      return;
    }

    try {
      const result = await changePassword(data.currentPassword, data.newPassword);
      
      if (result.success) {
        setPasswordMessage({ 
          type: 'success', 
          text: 'Password changed successfully! You will need to re-login on other devices.' 
        });
        
        passwordForm.reset();
        setShowPasswordForm(false);
        
        // Log the password change for audit purposes
        console.log(`Password changed for moderator user ${user?.uid}`);
      } else {
        setPasswordMessage({ 
          type: 'error', 
          text: result.error || 'Failed to change password.' 
        });
      }
    } catch {
      setPasswordMessage({ type: 'error', text: 'Failed to change password. Please try again.' });
    }
  };

  return (
    <div className="p-6 space-y-8">
      {/* Moderator Account Information Section */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Moderator Account</h2>
            <p className="text-sm text-gray-500 mt-1">
              Limited account settings for moderator users
            </p>
          </div>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
            <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Moderator
          </span>
        </div>

        {/* Basic Account Info - Read Only */}
        <div className="bg-gray-50 rounded-lg p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Display Name
              </label>
              <input
                type="text"
                value={user?.displayName || 'Not set'}
                disabled
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600"
              />
              <p className="mt-1 text-xs text-gray-500">Managed by your project administrator</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600"
              />
              <p className="mt-1 text-xs text-gray-500">Email cannot be changed</p>
            </div>
          </div>
          
          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-md">
            <div className="flex">
              <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-blue-800">
                  Moderator Account Limitations
                </h3>
                <div className="mt-2 text-sm text-blue-700">
                  <p>
                    As a moderator, you can only change your password. Other account details are managed by your project administrator. 
                    To access additional settings sections, contact your project lead to grant you the necessary permissions.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Divider */}
      <hr className="border-gray-200" />

      {/* Password Section */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Password</h2>
          {!showPasswordForm && (
            <button
              onClick={() => setShowPasswordForm(true)}
              className="px-4 py-2 bg-indigo-500 text-white font-medium rounded-lg hover:bg-indigo-600 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
            >
              Change Password
            </button>
          )}
        </div>

        {passwordMessage && (
          <div className={`mb-4 p-4 rounded-lg ${
            passwordMessage.type === 'success' 
              ? 'bg-green-50 text-green-800 border border-green-200' 
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}>
            {passwordMessage.text}
          </div>
        )}

        {showPasswordForm ? (
          <form onSubmit={passwordForm.handleSubmit(handlePasswordSubmit)} className="space-y-6">
            <div>
              <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700 mb-2">
                Current Password
              </label>
              <input
                type="password"
                id="currentPassword"
                {...passwordForm.register('currentPassword', { required: true })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Enter your current password"
              />
            </div>
            
            <div>
              <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-2">
                New Password
              </label>
              <input
                type="password"
                id="newPassword"
                {...passwordForm.register('newPassword', { required: true, minLength: 12 })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Enter new password (min. 12 characters)"
              />
              <p className="mt-1 text-xs text-gray-500">
                Password must be at least 12 characters with mixed case, numbers, and special characters
              </p>
            </div>
            
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
                Confirm New Password
              </label>
              <input
                type="password"
                id="confirmPassword"
                {...passwordForm.register('confirmPassword', { required: true })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Confirm your new password"
              />
            </div>

            <div className="flex space-x-4">
              <button
                type="submit"
                className="px-6 py-2 bg-indigo-500 text-white font-medium rounded-lg hover:bg-indigo-600 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                Update Password
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPasswordForm(false);
                  passwordForm.reset();
                  setPasswordMessage(null);
                }}
                className="px-6 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="bg-gray-50 rounded-lg p-6">
            <div className="text-center">
              <svg className="mx-auto h-12 w-12 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2-2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">Password Management</h3>
              <p className="mt-1 text-sm text-gray-500">
                Click "Change Password" to update your moderator account password.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Security Information for Moderators */}
      <div className="bg-purple-50 border border-purple-200 rounded-lg p-6">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-purple-800">Moderator Security Features</h3>
            <div className="mt-2 text-sm text-purple-700">
              <ul className="list-disc list-inside space-y-1">
                <li>Your session expires after 30 minutes for enhanced security</li>
                <li>Password changes are rate-limited to prevent abuse</li>
                <li>All moderator actions are logged and audited</li>
                <li>Additional permissions can be granted by your project administrator</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}