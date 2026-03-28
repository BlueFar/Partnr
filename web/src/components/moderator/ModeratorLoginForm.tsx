'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useRouter, useSearchParams } from 'next/navigation';
import { moderatorService } from '../../services/moderatorService';
import { sanitizeEmail, isValidEmail } from '../../utils/moderatorSecurity';

interface LoginFormData {
  email: string;
  password: string;
  rememberMe: boolean;
}

interface ModeratorLoginFormProps {
  onSuccess: (moderator: any, token: string) => void;
  onError: (error: string) => void;
}

export function ModeratorLoginForm({ onSuccess, onError }: ModeratorLoginFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [rateLimitInfo, setRateLimitInfo] = useState<{
    remaining: number;
    resetTime?: Date;
    isBlocked: boolean;
  } | null>(null);
  const [setupSuccess, setSetupSuccess] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();
  
  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm<LoginFormData>();

  // Check for setup success message
  useEffect(() => {
    if (searchParams.get('setup') === 'success') {
      setSetupSuccess(true);
      // Clear the URL parameter
      const newSearchParams = new URLSearchParams(searchParams);
      newSearchParams.delete('setup');
      router.replace('/login?' + newSearchParams.toString());
    }
  }, [searchParams, router]);

  const onSubmit = async (data: LoginFormData) => {
    const sanitizedEmail = sanitizeEmail(data.email);
    
    if (!isValidEmail(sanitizedEmail)) {
      setError('email', { type: 'manual', message: 'Invalid email format' });
      return;
    }

    setIsLoading(true);
    
    try {
      // Get client IP and user agent for security tracking
      const clientInfo = {
        ipAddress: await getClientIP(),
        userAgent: navigator.userAgent,
      };

      const result = await moderatorService.authenticateModerator(
        sanitizedEmail,
        data.password,
        clientInfo.ipAddress,
        clientInfo.userAgent
      );

      if (result.success && result.moderator && result.token) {
        // Store token securely
        if (data.rememberMe) {
          localStorage.setItem('moderator_token', result.token);
        } else {
          sessionStorage.setItem('moderator_token', result.token);
        }
        
        onSuccess(result.moderator, result.token);
        setRateLimitInfo(null);
      } else {
        // Handle specific error cases
        if (result.error?.includes('Rate limit') || result.error?.includes('Too many')) {
          const match = result.error.match(/Try again after (.+)/);
          setRateLimitInfo({
            remaining: 0,
            resetTime: match ? new Date(match[1]) : undefined,
            isBlocked: true,
          });
        } else if (result.error?.includes('temporarily unavailable')) {
          // IP has been flagged by honeypot detection
          setRateLimitInfo({
            remaining: 0,
            isBlocked: true,
          });
        }
        
        onError(result.error || 'Login failed');
      }
    } catch (error) {
      onError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Get client IP address for security tracking
  const getClientIP = async (): Promise<string> => {
    try {
      const response = await fetch('/api/client-ip');
      const data = await response.json();
      return data.ip || '127.0.0.1';
    } catch {
      return '127.0.0.1';
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Success message for completed setup */}
        {setupSuccess && (
          <div className="bg-green-50 border border-green-200 rounded-md p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-green-800">Setup Complete!</h3>
                <p className="mt-2 text-sm text-green-700">
                  Your moderator account has been successfully created. You can now log in.
                </p>
              </div>
            </div>
          </div>
        )}

        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            Moderator Login
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            Sign in to your moderator account
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email Address
              </label>
              <input
                {...register('email', {
                  required: 'Email is required',
                })}
                type="email"
                autoComplete="email"
                className="mt-1 appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                placeholder="your@email.com"
                disabled={isLoading || rateLimitInfo?.isBlocked}
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <input
                {...register('password', {
                  required: 'Password is required',
                })}
                type="password"
                autoComplete="current-password"
                className="mt-1 appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                placeholder="Your password"
                disabled={isLoading || rateLimitInfo?.isBlocked}
              />
              {errors.password && (
                <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>
              )}
            </div>

            <div className="flex items-center">
              <input
                {...register('rememberMe')}
                id="rememberMe"
                type="checkbox"
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                disabled={isLoading || rateLimitInfo?.isBlocked}
              />
              <label htmlFor="rememberMe" className="ml-2 block text-sm text-gray-900">
                Keep me signed in (30-minute sessions for security)
              </label>
            </div>
          </div>

          {/* Rate limit or security warning */}
          {rateLimitInfo?.isBlocked && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">
                    {rateLimitInfo.resetTime ? 'Too Many Attempts' : 'Access Temporarily Restricted'}
                  </h3>
                  <div className="mt-2 text-sm text-red-700">
                    {rateLimitInfo.resetTime ? (
                      <p>
                        You've exceeded the maximum login attempts. Please try again after{' '}
                        {rateLimitInfo.resetTime.toLocaleTimeString()}.
                      </p>
                    ) : (
                      <p>
                        Suspicious activity detected. Please contact your project administrator
                        if you believe this is an error.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div>
            <button
              type="submit"
              disabled={isLoading || rateLimitInfo?.isBlocked}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Signing in...
                </>
              ) : rateLimitInfo?.isBlocked ? (
                'Access Restricted'
              ) : (
                'Sign In'
              )}
            </button>
          </div>
        </form>

        {/* Security notice */}
        <div className="mt-6 p-4 bg-gray-50 rounded-md">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-gray-700">Security Features</h3>
              <div className="mt-2 text-sm text-gray-600">
                <ul className="list-disc list-inside space-y-1">
                  <li>Login attempts are monitored and rate-limited</li>
                  <li>Sessions expire after 30 minutes of inactivity</li>
                  <li>Suspicious activity is automatically detected and blocked</li>
                  <li>All login attempts are logged for security auditing</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}