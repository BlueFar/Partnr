'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import TagInput from '@/components/ui/TagInput';
import { 
  sanitizeInput, 
  validateURL, 
  validateSocialURL, 
  validatePasswordStrength,
  validateTextContent,
  passwordChangeRateLimit
} from '@/utils/settingsValidation';

interface AccountFormData {
  displayName: string;
  username: string;
  website: string;
  discord: string;
  x: string;
  telegram: string;
  projectName: string;
  projectDescription: string;
  projectTypes: string[];
  blockchainSupport: string[];
}

interface PasswordChangeData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export default function AccountTab() {
  const { user, changePassword } = useAuth();
  const { fetchProfile, updateProfile, isLoading } = useProfile();
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [accountMessage, setAccountMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [passwordMessage, setPasswordMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const accountForm = useForm<AccountFormData>({
    defaultValues: {
      displayName: '',
      username: '',
      website: '',
      discord: '',
      x: '',
      telegram: '',
      projectName: '',
      projectDescription: '',
      projectTypes: [],
      blockchainSupport: [],
    }
  });

  const passwordForm = useForm<PasswordChangeData>({
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    }
  });

  // Load user data on component mount
  useEffect(() => {
    const loadUserData = async () => {
      if (user) {
        try {
          const result = await fetchProfile();
          if (result.success && result.data) {
            accountForm.setValue('displayName', result.data.displayName || user.displayName || '');
            accountForm.setValue('username', result.data.username || '');
            accountForm.setValue('website', result.data.website || '');
            accountForm.setValue('discord', result.data.discord || '');
            accountForm.setValue('x', result.data.x || '');
            accountForm.setValue('telegram', result.data.telegram || '');
            accountForm.setValue('projectName', result.data.projectName || '');
            accountForm.setValue('projectDescription', result.data.projectDescription || '');
            accountForm.setValue('projectTypes', result.data.project_types || []);
            accountForm.setValue('blockchainSupport', result.data.blockchain_support || []);
          } else {
            // Fallback to user auth data if no profile found
            accountForm.setValue('displayName', user.displayName || '');
            accountForm.setValue('username', ''); // Username should be set by user, not email
          }
        } catch (error) {
          console.error('Error loading profile:', error);
          // Fallback to user auth data
          accountForm.setValue('displayName', user.displayName || '');
          accountForm.setValue('username', '');
        }
      }
    };

    loadUserData();
  }, [user, fetchProfile, accountForm]);

  const handleAccountSubmit = async (data: AccountFormData) => {
    setAccountMessage(null);
    
    try {
      // Validate website URL
      const websiteValidation = validateURL(data.website);
      if (!websiteValidation.isValid) {
        setAccountMessage({ type: 'error', text: `Website: ${websiteValidation.error}` });
        return;
      }

      // Validate social URLs
      const socialValidations = [
        { field: 'discord', url: data.discord },
        { field: 'x', url: data.x },
        { field: 'telegram', url: data.telegram }
      ];

      for (const social of socialValidations) {
        if (social.url) {
          const validation = validateSocialURL(social.field, social.url);
          if (!validation.isValid) {
            setAccountMessage({ type: 'error', text: `${social.field}: ${validation.error}` });
            return;
          }
        }
      }

      // Validate project description
      const projectDescValidation = validateTextContent(data.projectDescription, 2000);
      if (!projectDescValidation.isValid) {
        setAccountMessage({ type: 'error', text: projectDescValidation.error || 'Invalid project description content.' });
        return;
      }

      // Sanitize all input data
      const sanitizedData = {
        displayName: sanitizeInput(data.displayName),
        username: sanitizeInput(data.username),
        website: sanitizeInput(data.website),
        discord: sanitizeInput(data.discord),
        x: sanitizeInput(data.x),
        telegram: sanitizeInput(data.telegram),
        projectName: sanitizeInput(data.projectName),
        projectDescription: projectDescValidation.sanitized,
        project_types: data.projectTypes,
        blockchain_support: data.blockchainSupport,
      };

      const result = await updateProfile(sanitizedData);

      if (result.success) {
        setAccountMessage({ type: 'success', text: 'Account settings updated successfully!' });
      } else {
        setAccountMessage({ type: 'error', text: result.error || 'Failed to update account settings.' });
      }
    } catch {
      setAccountMessage({ type: 'error', text: 'An unexpected error occurred.' });
    }
  };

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
      // Use the real Firebase Auth password change function
      const result = await changePassword(data.currentPassword, data.newPassword);
      
      if (result.success) {
        setPasswordMessage({ 
          type: 'success', 
          text: 'Password changed successfully! You will need to re-login on other devices.' 
        });
        
        passwordForm.reset();
        setShowPasswordForm(false);
        
        // Log the password change for audit purposes
        console.log(`Password changed for user ${user?.uid}`);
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
      {/* Account Information Section */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Account Information</h2>
        
        {accountMessage && (
          <div className={`mb-4 p-4 rounded-lg ${
            accountMessage.type === 'success' 
              ? 'bg-green-50 text-green-800 border border-green-200' 
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}>
            {accountMessage.text}
          </div>
        )}

        <form onSubmit={accountForm.handleSubmit(handleAccountSubmit)} className="space-y-6">
          {/* Display Name, Username & Email */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label htmlFor="displayName" className="block text-sm font-medium text-gray-700 mb-2">
                Full Name
              </label>
              <input
                type="text"
                id="displayName"
                {...accountForm.register('displayName')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Enter your display name"
              />
            </div>
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-2">
                Username
              </label>
              <input
                type="text"
                id="username"
                {...accountForm.register('username', { 
                  required: 'Username is required',
                  minLength: { value: 3, message: 'Username must be at least 3 characters' },
                  pattern: { value: /^[a-zA-Z0-9_]+$/, message: 'Username can only contain letters, numbers, and underscores' }
                })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Choose a unique username"
              />
              {accountForm.formState.errors.username && (
                <p className="mt-1 text-sm text-red-600">
                  {accountForm.formState.errors.username.message}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                value={user?.email || ''}
                disabled
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                placeholder="Your email address"
              />
              <p className="mt-1 text-xs text-gray-500">Email cannot be changed</p>
            </div>
          </div>


          {/* Project Information */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">Project Information</h3>
            <div className="space-y-6">
              {/* Project Name */}
              <div>
                <label htmlFor="projectName" className="block text-sm font-medium text-gray-700 mb-2">
                  Project Name
                </label>
                <input
                  type="text"
                  id="projectName"
                  {...accountForm.register('projectName')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Enter your project name"
                />
              </div>

              {/* Project Description */}
              <div>
                <label htmlFor="projectDescription" className="block text-sm font-medium text-gray-700 mb-2">
                  Project Description
                </label>
                <textarea
                  id="projectDescription"
                  {...accountForm.register('projectDescription')}
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Describe your project..."
                />
              </div>

              {/* Project Type Tags */}
              <TagInput
                label="Project Type Tags"
                value={accountForm.watch('projectTypes')}
                onChange={(tags) => accountForm.setValue('projectTypes', tags)}
                placeholder="Search for project types..."
                type="project_types"
                maxTags={5}
              />

              {/* Blockchain Support Tags */}
              <TagInput
                label="Blockchain Support"
                value={accountForm.watch('blockchainSupport')}
                onChange={(tags) => accountForm.setValue('blockchainSupport', tags)}
                placeholder="Search for supported blockchains..."
                type="blockchain_support"
                maxTags={10}
              />
            </div>
          </div>

          {/* Social Links */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">Social Links</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <label htmlFor="website" className="block text-sm font-medium text-gray-700 mb-2">
                  Website
                </label>
                <input
                  type="url"
                  id="website"
                  {...accountForm.register('website')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="https://yourwebsite.com"
                />
              </div>
              <div>
                <label htmlFor="discord" className="block text-sm font-medium text-gray-700 mb-2">
                  Discord
                </label>
                <input
                  type="url"
                  id="discord"
                  {...accountForm.register('discord')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="https://discord.gg/..."
                />
              </div>
              <div>
                <label htmlFor="x" className="block text-sm font-medium text-gray-700 mb-2">
                  X (Twitter)
                </label>
                <input
                  type="url"
                  id="x"
                  {...accountForm.register('x')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="https://x.com/..."
                />
              </div>
              <div>
                <label htmlFor="telegram" className="block text-sm font-medium text-gray-700 mb-2">
                  Telegram
                </label>
                <input
                  type="url"
                  id="telegram"
                  {...accountForm.register('telegram')}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="https://t.me/..."
                />
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-2 bg-indigo-500 text-white font-medium rounded-lg hover:bg-indigo-600 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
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
                {...passwordForm.register('newPassword', { required: true, minLength: 8 })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Enter new password (min. 8 characters)"
              />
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
        ) : null}
      </div>
    </div>
  );
}