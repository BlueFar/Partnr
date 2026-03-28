'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { moderatorService } from '../../services/moderatorService';
import { validateEmailFormat, sanitizeEmailInput } from '../../utils/moderatorSecurity';
import { ModeratorPermissions } from '../../types/moderator';

interface InvitationFormData {
  email: string;
  canEditAccountSettings: boolean;
  canEditPrivacySettings: boolean;
  honeypot?: string;
}

interface ModeratorInvitationFormProps {
  projectId: string;
  onInvitationSent: (email: string) => void;
  onError: (error: string) => void;
  invitedBy: string;
}

export function ModeratorInvitationForm({
  projectId,
  onInvitationSent,
  onError,
  invitedBy,
}: ModeratorInvitationFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [rateLimitInfo, setRateLimitInfo] = useState<{
    remaining: number;
    resetTime?: Date;
  } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setError,
  } = useForm<InvitationFormData>();

  const validateEmail = (email: string) => {
    const sanitized = sanitizeEmailInput(email);
    if (!validateEmailFormat(sanitized)) {
      return 'Please enter a valid email address';
    }
    return true;
  };

  const onSubmit = async (data: InvitationFormData) => {
    setIsLoading(true);
    
    try {
      const permissions: ModeratorPermissions = {
        canEditAccountSettings: data.canEditAccountSettings,
        canEditPrivacySettings: data.canEditPrivacySettings,
      };
      
      const result = await moderatorService.inviteModerator(
        projectId,
        data.email,
        permissions,
        invitedBy
      );

      if (result.success) {
        onInvitationSent(sanitizeEmailInput(data.email));
        reset();
        setRateLimitInfo(null);
      } else {
        // Handle rate limiting information
        if (result.error?.includes('Rate limit exceeded')) {
          const match = result.error.match(/Try again after (.+)/);
          if (match) {
            setRateLimitInfo({
              remaining: 0,
              resetTime: new Date(match[1]),
            });
          }
        }
        
        if (result.error?.includes('email')) {
          setError('email', { 
            type: 'manual', 
            message: result.error 
          });
        } else {
          onError(result.error || 'Failed to send invitation');
        }
      }
    } catch (error) {
      onError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        Invite Moderator
      </h3>
      
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Hidden honeypot field */}
        <input
          {...register('honeypot')}
          type="text"
          style={{ display: 'none' }}
          tabIndex={-1}
          autoComplete="off"
        />
        
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
            Email Address
          </label>
          <input
            {...register('email', {
              required: 'Email is required',
              validate: validateEmail,
            })}
            type="email"
            id="email"
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            placeholder="moderator@example.com"
            disabled={isLoading}
            autoComplete="email"
          />
          {errors.email && (
            <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
          )}
        </div>

        {/* Permissions */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Permissions
          </label>
          <div className="space-y-2">
            <label className="flex items-center">
              <input
                {...register('canEditAccountSettings')}
                type="checkbox"
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                defaultChecked={true}
              />
              <span className="ml-2 text-sm text-gray-700">
                Can edit Account Settings
              </span>
            </label>
            <label className="flex items-center">
              <input
                {...register('canEditPrivacySettings')}
                type="checkbox"
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <span className="ml-2 text-sm text-gray-700">
                Can edit Privacy Settings
              </span>
            </label>
          </div>
        </div>

        {/* Rate limit warning */}
        {rateLimitInfo && rateLimitInfo.remaining === 0 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-yellow-800">
                  Rate limit exceeded
                </h3>
                <div className="mt-2 text-sm text-yellow-700">
                  <p>
                    You've reached the maximum number of invitations for this time period. 
                    {rateLimitInfo.resetTime && (
                      <> Try again after {rateLimitInfo.resetTime.toLocaleTimeString()}.</>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-between items-center">
          <p className="text-sm text-gray-500">
            Moderator will receive a secure setup link valid for 24 hours
          </p>
          
          <button
            type="submit"
            disabled={isLoading || (rateLimitInfo?.remaining === 0)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Sending...
              </>
            ) : (
              'Send Invitation'
            )}
          </button>
        </div>
      </form>

      {/* Security notice */}
      <div className="mt-4 p-3 bg-gray-50 rounded-md">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3 flex-1 md:flex md:justify-between">
            <p className="text-sm text-gray-700">
              <strong>Security:</strong> Invitations use secure, one-time tokens with 24-hour expiration. 
              Rate limiting prevents abuse (max 10 invitations per 15 minutes).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}