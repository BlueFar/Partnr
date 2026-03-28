'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useForm } from 'react-hook-form';
import { InputSanitizer } from '@/utils/sanitizer';

interface ProfileFormData {
  bio: string;
  website: string;
  discord: string;
  x: string;
  telegram: string;
}

interface ProfileFormProps {
  initialData?: Partial<ProfileFormData>;
  onSubmit: (data: ProfileFormData) => Promise<void>;
  isEditing?: boolean;
}

const ProfileForm: React.FC<ProfileFormProps> = ({ 
  initialData = {}, 
  onSubmit, 
  isEditing = false 
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setError,
    clearErrors
  } = useForm<ProfileFormData>({
    defaultValues: {
      bio: initialData.bio || '',
      website: initialData.website || '',
      discord: initialData.discord || '',
      x: initialData.x || '',
      telegram: initialData.telegram || ''
    }
  });

  const validateUrl = (value: string, platform?: 'discord' | 'x' | 'telegram') => {
    if (!value) return true; // Optional field
    
    if (platform) {
      const sanitized = InputSanitizer.sanitizeSocialUrl(value, platform);
      return sanitized === value || `Invalid ${platform} URL format`;
    } else {
      const sanitized = InputSanitizer.sanitizeUrl(value);
      return sanitized === value || 'Invalid URL format';
    }
  };

  const validateBio = (value: string) => {
    if (!value) return 'Bio is required';
    if (value.length < 10) return 'Bio must be at least 10 characters';
    if (value.length > 1000) return 'Bio must be less than 1000 characters';
    
    const sanitized = InputSanitizer.sanitizeBio(value);
    return sanitized === value || 'Bio contains invalid characters';
  };

  const onFormSubmit = async (data: ProfileFormData) => {
    setIsSubmitting(true);
    setSubmitError(null);
    clearErrors();

    try {
      // Sanitize all inputs before submission
      const sanitizedData: ProfileFormData = {
        bio: InputSanitizer.sanitizeBio(data.bio),
        website: data.website ? InputSanitizer.sanitizeUrl(data.website) : '',
        discord: data.discord ? InputSanitizer.sanitizeSocialUrl(data.discord, 'discord') : '',
        x: data.x ? InputSanitizer.sanitizeSocialUrl(data.x, 'x') : '',
        telegram: data.telegram ? InputSanitizer.sanitizeSocialUrl(data.telegram, 'telegram') : ''
      };

      // Validate sanitized data
      if (!sanitizedData.bio) {
        setError('bio', { message: 'Bio contains invalid content after sanitization' });
        return;
      }

      await onSubmit(sanitizedData);
    } catch (error) {
      console.error('Profile submission error:', error);
      setSubmitError(error instanceof Error ? error.message : 'Failed to save profile');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {submitError && (
        <div style={{ 
          backgroundColor: '#fef2f2', 
          border: '1px solid #fecaca', 
          borderRadius: '8px', 
          padding: '16px' 
        }}>
          <p style={{ fontSize: '14px', color: '#dc2626', margin: 0 }}>{submitError}</p>
        </div>
      )}

      {/* Bio Field */}
      <div>
        <label htmlFor="bio" style={{ 
          display: 'block', 
          fontSize: '14px', 
          fontWeight: '500', 
          color: '#374151', 
          marginBottom: '8px' 
        }}>
          Project Bio *
        </label>
        <textarea
          id="bio"
          rows={4}
          style={{
            width: '100%',
            padding: '12px',
            border: `1px solid ${errors.bio ? '#fca5a5' : '#d1d5db'}`,
            borderRadius: '8px',
            fontSize: '14px',
            lineHeight: '1.5',
            resize: 'vertical',
            fontFamily: 'inherit'
          }}
          placeholder="Describe your project, its goals, and what kind of partners you're looking for..."
          {...register('bio', { 
            required: 'Bio is required',
            validate: validateBio
          })}
        />
        {errors.bio && (
          <p style={{ marginTop: '4px', fontSize: '14px', color: '#dc2626' }}>{errors.bio.message}</p>
        )}
        <p style={{ marginTop: '4px', fontSize: '12px', color: '#6b7280' }}>
          {watch('bio')?.length || 0}/1000 characters
        </p>
      </div>

      {/* Website Field */}
      <div>
        <label htmlFor="website" style={{ 
          display: 'block', 
          fontSize: '14px', 
          fontWeight: '500', 
          color: '#374151', 
          marginBottom: '8px' 
        }}>
          Website
        </label>
        <input
          type="url"
          id="website"
          style={{
            width: '100%',
            padding: '12px',
            border: `1px solid ${errors.website ? '#fca5a5' : '#d1d5db'}`,
            borderRadius: '8px',
            fontSize: '14px'
          }}
          placeholder="https://yourproject.com"
          {...register('website', { 
            validate: (value) => validateUrl(value)
          })}
        />
        {errors.website && (
          <p style={{ marginTop: '4px', fontSize: '14px', color: '#dc2626' }}>{errors.website.message}</p>
        )}
      </div>

      {/* Social Media Links */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <h3 style={{ 
            fontSize: '18px', 
            fontWeight: '600', 
            color: '#111827', 
            margin: '0 0 8px 0' 
          }}>Social Media Links</h3>
          <p style={{ 
            fontSize: '14px', 
            color: '#6b7280', 
            margin: 0 
          }}>
            Add your project&apos;s social media presence to help partners connect with you.
          </p>
        </div>

        {/* Discord */}
        <div>
          <label htmlFor="discord" style={{ 
            display: 'flex', 
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px', 
            fontWeight: '500', 
            color: '#374151', 
            marginBottom: '8px' 
          }}>
            <Image 
              src="/icons/discord.png" 
              alt="Discord"
              width={16}
              height={16}
              style={{ 
                objectFit: 'contain'
              }}
            />
            Discord
          </label>
          <input
            type="url"
            id="discord"
            style={{
              width: '100%',
              padding: '12px',
              border: `1px solid ${errors.discord ? '#fca5a5' : '#d1d5db'}`,
              borderRadius: '8px',
              fontSize: '14px'
            }}
            placeholder="https://discord.gg/yourinvite"
            {...register('discord', { 
              validate: (value) => validateUrl(value, 'discord')
            })}
          />
          {errors.discord && (
            <p style={{ marginTop: '4px', fontSize: '14px', color: '#dc2626' }}>{errors.discord.message}</p>
          )}
        </div>

        {/* X (Twitter) */}
        <div>
          <label htmlFor="x" style={{ 
            display: 'flex', 
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px', 
            fontWeight: '500', 
            color: '#374151', 
            marginBottom: '8px' 
          }}>
            <Image 
              src="/icons/x.png" 
              alt="X (Twitter)"
              width={16}
              height={16}
              style={{ 
                objectFit: 'contain'
              }}
            />
            X (Twitter)
          </label>
          <input
            type="url"
            id="x"
            style={{
              width: '100%',
              padding: '12px',
              border: `1px solid ${errors.x ? '#fca5a5' : '#d1d5db'}`,
              borderRadius: '8px',
              fontSize: '14px'
            }}
            placeholder="https://x.com/yourusername"
            {...register('x', { 
              validate: (value) => validateUrl(value, 'x')
            })}
          />
          {errors.x && (
            <p style={{ marginTop: '4px', fontSize: '14px', color: '#dc2626' }}>{errors.x.message}</p>
          )}
        </div>

        {/* Telegram */}
        <div>
          <label htmlFor="telegram" style={{ 
            display: 'flex', 
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px', 
            fontWeight: '500', 
            color: '#374151', 
            marginBottom: '8px' 
          }}>
            <Image 
              src="/icons/telegram.png" 
              alt="Telegram"
              width={16}
              height={16}
              style={{ 
                objectFit: 'contain'
              }}
            />
            Telegram
          </label>
          <input
            type="url"
            id="telegram"
            style={{
              width: '100%',
              padding: '12px',
              border: `1px solid ${errors.telegram ? '#fca5a5' : '#d1d5db'}`,
              borderRadius: '8px',
              fontSize: '14px'
            }}
            placeholder="https://t.me/yourusername"
            {...register('telegram', { 
              validate: (value) => validateUrl(value, 'telegram')
            })}
          />
          {errors.telegram && (
            <p style={{ marginTop: '4px', fontSize: '14px', color: '#dc2626' }}>{errors.telegram.message}</p>
          )}
        </div>
      </div>

      {/* Submit Button */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'flex-end', 
        gap: '12px', 
        paddingTop: '24px', 
        borderTop: '1px solid #e5e7eb' 
      }}>
        <button
          type="button"
          style={{
            padding: '10px 16px',
            fontSize: '14px',
            fontWeight: '500',
            color: '#374151',
            backgroundColor: '#fff',
            border: '1px solid #d1d5db',
            borderRadius: '8px',
            cursor: 'pointer'
          }}
          onClick={() => window.history.back()}
          onMouseOver={(e) => {
            e.target.style.backgroundColor = '#f9fafb';
          }}
          onMouseOut={(e) => {
            e.target.style.backgroundColor = '#fff';
          }}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          style={{
            padding: '10px 16px',
            fontSize: '14px',
            fontWeight: '500',
            color: '#fff',
            backgroundColor: isSubmitting ? '#9ca3af' : '#3b82f6',
            border: 'none',
            borderRadius: '8px',
            cursor: isSubmitting ? 'not-allowed' : 'pointer'
          }}
          onMouseOver={(e) => {
            if (!isSubmitting) {
              e.target.style.backgroundColor = '#2563eb';
            }
          }}
          onMouseOut={(e) => {
            if (!isSubmitting) {
              e.target.style.backgroundColor = '#3b82f6';
            }
          }}
        >
          {isSubmitting ? 'Saving...' : isEditing ? 'Update Profile' : 'Create Profile'}
        </button>
      </div>
    </form>
  );
};

export default ProfileForm;