'use client';

import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useAuth } from '@/hooks/useAuth';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { sanitizeInput } from '@/utils/settingsValidation';

interface PrivacyFormData {
  messagePrivacy: 'open' | 'restricted';
}

export default function PrivacyTab() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const form = useForm<PrivacyFormData>({
    defaultValues: {
      messagePrivacy: 'open',
    }
  });

  // Load current privacy settings
  useEffect(() => {
    const loadPrivacySettings = async () => {
      if (!user?.uid) return;

      try {
        const userRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userRef);
        
        if (userDoc.exists()) {
          const userData = userDoc.data();
          form.setValue('messagePrivacy', userData.message_privacy || 'open');
        }
      } catch (error) {
        console.error('Error loading privacy settings:', error);
      }
    };

    loadPrivacySettings();
  }, [user?.uid, form]);

  const handleSubmit = async (data: PrivacyFormData) => {
    if (!user?.uid) return;
    
    setIsLoading(true);
    setMessage(null);

    try {
      // Sanitize and validate privacy setting
      const sanitizedPrivacy = sanitizeInput(data.messagePrivacy);
      if (!['open', 'restricted'].includes(sanitizedPrivacy)) {
        setMessage({ type: 'error', text: 'Invalid privacy setting selected.' });
        setIsLoading(false);
        return;
      }

      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        message_privacy: sanitizedPrivacy as 'open' | 'restricted',
        updated_at: new Date()
      });

      setMessage({ type: 'success', text: 'Privacy settings updated successfully!' });
      
      // Log the privacy change for audit purposes
      console.log(`Privacy setting changed for user ${user.uid}: ${sanitizedPrivacy}`);
    } catch (error) {
      console.error('Error updating privacy settings:', error);
      setMessage({ type: 'error', text: 'Failed to update privacy settings. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Privacy Settings</h2>
        
        {message && (
          <div className={`mb-6 p-4 rounded-lg ${
            message.type === 'success' 
              ? 'bg-green-50 text-green-800 border border-green-200' 
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}>
            {message.text}
          </div>
        )}

        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          {/* Message Privacy Settings */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 mb-4">Message Privacy</h3>
            <p className="text-sm text-gray-600 mb-4">
              Control who can send you direct messages on the platform.
            </p>
            
            <div className="space-y-4">
              <label className="flex items-start space-x-3">
                <input
                  type="radio"
                  value="open"
                  {...form.register('messagePrivacy')}
                  className="mt-1 h-4 w-4 text-indigo-600 border-gray-300 focus:ring-indigo-500"
                />
                <div>
                  <div className="text-sm font-medium text-gray-900">Open Messages</div>
                  <div className="text-sm text-gray-600">
                    Anyone on the platform can send you direct messages. This helps you connect with more potential partners and opportunities.
                  </div>
                </div>
              </label>
              
              <label className="flex items-start space-x-3">
                <input
                  type="radio"
                  value="restricted"
                  {...form.register('messagePrivacy')}
                  className="mt-1 h-4 w-4 text-indigo-600 border-gray-300 focus:ring-indigo-500"
                />
                <div>
                  <div className="text-sm font-medium text-gray-900">Restricted Messages</div>
                  <div className="text-sm text-gray-600">
                    Only users you have connected with or approved can send you direct messages. This provides more privacy and control.
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Additional Privacy Settings Section */}
          <div className="pt-6 border-t border-gray-200">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Profile Visibility</h3>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="h-4 w-4 bg-green-500 rounded-full flex-shrink-0"></div>
                <div>
                  <div className="text-sm font-medium text-gray-900">Public Profile</div>
                  <div className="text-sm text-gray-600">
                    Your profile is visible to all platform users. This helps you be discovered by potential partners.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Data Processing Notice */}
          <div className="pt-6 border-t border-gray-200">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Data & Privacy</h3>
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-2">Your data is secure with us</p>
                <p>
                  We use enterprise-grade security measures to protect your personal information. 
                  Your data is never shared with third parties without your explicit consent. 
                  You can request data export or deletion by contacting our support team.
                </p>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end pt-6">
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-2 bg-indigo-500 text-white font-medium rounded-lg hover:bg-indigo-600 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Saving...' : 'Save Privacy Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}